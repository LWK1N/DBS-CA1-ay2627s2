--
-- PostgreSQL database dump
--

\restrict hIyyMNbKy2nx670WQ9uOEzAq5Nzwv5LhDGI1jtgVXqXvozbiEpBCVbZW340S3aR

-- Dumped from database version 18.4
-- Dumped by pg_dump version 18.4

-- Started on 2026-12-29 16:37:43

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 245 (class 1255 OID 83659)
-- Name: create_comment(integer, integer, text, integer); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.create_comment(IN p_member_id integer, IN p_review_id integer, IN p_comment_text text, IN p_parent_comment_id integer DEFAULT NULL::integer)
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_review_author_id INTEGER;
    v_parent_member_id INTEGER;
BEGIN
    -- Validate member
    IF NOT EXISTS (
        SELECT 1
        FROM public.member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- Retrieve review author
    SELECT member_id
    INTO v_review_author_id
    FROM public.review
    WHERE id = p_review_id;

    -- Validate review
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review does not exist.';
    END IF;

    -- Validate comment content
    IF p_comment_text IS NULL
        OR TRIM(p_comment_text) = '' THEN

        RAISE EXCEPTION 'Comment cannot be empty.';
    END IF;

    -- Check whether it is a top-level comment
    IF p_parent_comment_id IS NULL THEN

        -- Review author cannot create a top-level comment
        IF p_member_id = v_review_author_id THEN

            RAISE EXCEPTION 'You cannot create a top-level comment on your own review.';

        END IF;
    
    ELSE
        -- Retrieve parent comment author
        SELECT member_id
        INTO v_parent_member_id
        FROM public.comment
        WHERE id = p_parent_comment_id
        AND review_id = p_review_id
        AND is_deleted = FALSE
        FOR SHARE;

        -- Validate parent comment
        IF NOT FOUND THEN

            RAISE EXCEPTION 'Parent comment does not exist or belongs to another review.';
        
        END IF;

        -- Review author can only reply to other members
        IF p_member_id = v_review_author_id
            AND v_parent_member_id = p_member_id THEN

            RAISE EXCEPTION 'You can only reply to comments made by other members on your review.';

        END IF;
    
    END IF;

    -- Insert comment or reply
    INSERT INTO public.comment(
        member_id,
        review_id,
        comment_text,
        parent_comment_id
    )
    VALUES(
        p_member_id,
        p_review_id,
        p_comment_text,
        p_parent_comment_id
    );

END;
$$;


--
-- TOC entry 247 (class 1255 OID 83650)
-- Name: create_review(integer, integer, integer, text); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.create_review(IN p_member_id integer, IN p_product_id integer, IN p_rating integer, IN p_review_text text)
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Validate member
    IF NOT EXISTS (
        SELECT 1 
        FROM public.member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- Validate product
    IF NOT EXISTS (
        SELECT 1
        FROM public.product
        WHERE id = p_product_id
    ) THEN
        RAISE EXCEPTION 'Product does not exist.';
    END IF;

    -- Validate rating
    IF p_rating IS NULL
        OR p_rating NOT BETWEEN 1 AND 5 THEN

        RAISE EXCEPTION
            'Rating must be between 1 and 5.';
    END IF;

    -- Validate review content
    IF p_review_text IS NULL
        OR TRIM(p_review_text) = '' THEN

        RAISE EXCEPTION
            'Review content cannot be empty.';
    END IF;

    -- Validate completed purchase
    IF NOT EXISTS (
        SELECT 1
        FROM public.sale_order so
        JOIN public.sale_order_item soi
            ON so.id = soi.sale_order_id
        WHERE so.member_id = p_member_id
        AND soi.product_id = p_product_id
        AND so.status = 'COMPLETED'
    ) THEN
        RAISE EXCEPTION
            'You can only review products from completed orders.';
    END IF;

    -- Prevent duplicate reviews
    IF EXISTS (
        SELECT 1
        FROM public.review
        WHERE member_id = p_member_id
        AND product_id = p_product_id
    ) THEN
        RAISE EXCEPTION
            'You have already reviewed this product.';
    END IF;

    -- INSERT new review
    INSERT INTO public.review(
        member_id,
        product_id,
        rating,
        review_text
    )
    values (
        p_member_id,
        p_product_id,
        p_rating,
        p_review_text
    );

END;
$$;


--
-- TOC entry 252 (class 1255 OID 83665)
-- Name: delete_comment(integer, integer); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.delete_comment(IN p_member_id integer, IN p_comment_id integer)
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Validate member
    IF NOT EXISTS (
        SELECT 1
        FROM public.member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- Validate comment ownership
    PERFORM 1
    FROM public.comment
    WHERE id = p_comment_id
    AND member_id = p_member_id
    AND is_deleted = FALSE
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Comment does not exist or you are not authorized to delete it.';
    END IF;

    -- Check whether the comment has replies
    IF EXISTS (
        SELECT 1
        FROM public.comment
        WHERE parent_comment_id = p_comment_id
    ) THEN
        -- Preserve the replies
        UPDATE public.comment
        SET comment_text = 'This comment has been deleted.',
            is_deleted = TRUE
        WHERE id = p_comment_id;

    ELSE
        -- Delete comments without replies
        DELETE FROM public.comment
        WHERE id = p_comment_id;
    
    END IF;
END;
$$;


--
-- TOC entry 249 (class 1255 OID 83656)
-- Name: delete_review(integer, integer); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.delete_review(IN p_member_id integer, IN p_review_id integer)
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Validate member
    IF NOT EXISTS (
        SELECT 1
        FROM public.member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exists.';
    END IF;

    -- Delete only reviews belonging to this member
    DELETE FROM public.review
    WHERE id = p_review_id
    AND member_id = p_member_id;

    -- Check wheter a review was deleted
    IF NOT FOUND THEN
        RAISE EXCEPTION 
            'Review does not exists or you are not authorized to delete it.';
    END IF;
END;
$$;


--
-- TOC entry 251 (class 1255 OID 83964)
-- Name: get_comments(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_comments(p_review_id integer) RETURNS TABLE(comment_id integer, review_id integer, member_id integer, member_username character varying, parent_comment_id integer, parent_username character varying, comment_text text, created_at timestamp without time zone, is_deleted boolean)
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Validate review
    IF NOT EXISTS (
        SELECT 1
        FROM public.review r
        WHERE r.id = p_review_id
    ) THEN
        RAISE EXCEPTION 'Review does not exist.';
    END IF;

    -- Retrieve comments belonging to the review
    RETURN QUERY
    SELECT
        c.id,
        c.review_Id,
        c.member_id,
        m.username::VARCHAR,
        c.parent_comment_id,
        pm.username::VARCHAR,
        c.comment_text,
        c.created_at,
        c.is_deleted
    FROM public.comment c
    JOIN public.member m
        ON c.member_id = m.id
    LEFT JOIN public.comment pc
        ON c.parent_comment_id = pc.id
    LEFT JOIN public.member pm
        ON pc.member_id = pm.id
    WHERE c.review_id =p_review_id
    ORDER BY c.created_at ASC, c.id ASC;
END;
$$;


--
-- TOC entry 246 (class 1255 OID 83988)
-- Name: get_product_rating_summary(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_product_rating_summary() RETURNS TABLE(product_id integer, average_rating numeric, review_count bigint)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.id,
        ROUND(AVG(r.rating), 1),
        COUNT(r.id)
    FROM public.product p
    LEFT JOIN public.review r
        ON p.id = r.product_id
    GROUP BY p.id
    ORDER BY p.id;
END;
$$;


--
-- TOC entry 244 (class 1255 OID 83653)
-- Name: get_reviewable_products(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_reviewable_products(p_member_id integer) RETURNS TABLE(id integer, name character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY

    SELECT DISTINCT
        p.id,
        p.name
    FROM public.product p
    JOIN public.sale_order_item soi
        ON p.id = soi.product_id
    JOIN public.sale_order so
        ON soi.sale_order_id = so.id
    WHERE so.member_id = p_member_id
    AND so.status = 'COMPLETED'
    AND NOT EXISTS (
        SELECT 1
        FROM public.review r
        WHERE r.member_id = p_member_id
        AND r.product_id = p.id
    )
    ORDER BY p.name;
END;
$$;


--
-- TOC entry 248 (class 1255 OID 83655)
-- Name: get_reviews(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_reviews(p_member_id integer) RETURNS TABLE(review_id integer, product_id integer, product_name character varying, rating integer, review_text text, created_at timestamp without time zone, updated_at timestamp without time zone)
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Validate member
    IF NOT EXISTS (
        SELECT 1
        FROM public.member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- Retrieve all reviews belonging to the member
    RETURN QUERY

    SELECT
        r.id,
        p.id,
        p.name,
        r.rating,
        r.review_text,
        r.created_at,
        r.updated_at
    FROM public.review r
    JOIN public.product p
        ON r.product_id = p.id
    WHERE r.member_id = p_member_id
    ORDER BY r.updated_at DESC, r.id DESC;
END;
$$;


--
-- TOC entry 253 (class 1255 OID 83985)
-- Name: get_sale_order_summary(date, date, character varying, character varying, character varying, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_sale_order_summary(p_start_date date DEFAULT NULL::date, p_end_date date DEFAULT NULL::date, p_product_type character varying DEFAULT NULL::character varying, p_gender character varying DEFAULT NULL::character varying, p_status character varying DEFAULT NULL::character varying, p_sort_by character varying DEFAULT 'order_date'::character varying) RETURNS TABLE(order_id integer, order_datetime timestamp without time zone, customer_name character varying, gender character varying, product_name character varying, product_type character varying, quantity numeric, unit_price numeric, total_amount numeric, status character varying, overall_orders bigint, overall_customers bigint, overall_revenue numeric, overall_avg_order_value numeric)
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Validate date range
    IF p_start_date IS NOT NULL
        AND p_end_date IS NOT NULL
        AND p_start_date > p_end_date THEN

        RAISE EXCEPTION 'Start date cannot be after end date.';

    END IF;

    -- Validate gender
    IF p_gender IS NOT NULL
        AND p_gender NOT IN ('M', 'F') THEN

        RAISE EXCEPTION 'Invalid gender.';

    END IF;

    -- Validate order status
    IF p_status IS NOT NULL
        AND p_status NOT IN (
            'COMPLETED',
            'CANCELLED',
            'PACKING'
        ) THEN

        RAISE EXCEPTION 'Invalid orde status.';

    END IF;

    -- Validate sorting option
    IF p_sort_by IS NULL
        OR p_sort_by NOT IN (
            'order_date',
            'total_amount',
            'customer_name',
            'status'
        ) THEN

        RAISE EXCEPTION 'Invalid sorting order.';

    END IF;

    RETURN QUERY

    -- Retrieve and filter sales data
    WITH filtered_sales AS (
        SELECT
            so.id AS order_id,
            so.order_datetime,
            m.id AS customer_id,
            m.username AS customer_name,
            m.gender::VARCHAR AS gender,
            p.id AS product_id,
            p.name AS product_name,
            p.product_type,
            soi.quantity,
            p.unit_price,
            so.status

        FROM public.sale_order so

        JOIN public.member m
            ON so.member_id = m.id

        JOIN public.sale_order_item soi
            ON so.id = soi.sale_order_id

        JOIN public.product p
            ON soi.product_id = p.id

        WHERE
            (p_start_date IS NULL OR so.order_datetime >= p_start_date)
            AND
            (p_end_date IS NULL OR so.order_datetime < p_end_date + 1)
            AND
            (p_product_type IS NULL OR p.product_type = p_product_type)
            AND
            (p_gender IS NULL OR m.gender = p_gender)
            AND
            (p_status IS NULL OR so.status = p_status)
    ),

    -- Group and aggregate each product
    order_summary AS (
        SELECT
            fs.order_id,
            fs.order_datetime,
            fs.customer_id,
            fs.customer_name,
            fs.gender,
            fs.product_id,
            fs.product_name,
            fs.product_type,
            SUM(fs.quantity) AS quantity,
            fs.unit_price,
            SUM(fs.quantity * fs.unit_price) AS total_amount,
            fs.status

        FROM filtered_sales fs
        GROUP BY
            fs.order_id,
            fs.order_datetime,
            fs.customer_id,
            fs.customer_name,
            fs.gender,
            fs.product_id,
            fs.product_name,
            fs.product_type,
            fs.unit_price,
            fs.status
    ),

    -- Calculate overall dashboard statistics
    overall_summary AS (
        SELECT
            COUNT(DISTINCT os.order_id) AS overall_orders,
            COUNT(DISTINCT os.customer_id) AS overall_customers,
            COALESCE(
                SUM(os.total_amount)
                FILTER (WHERE os.status = 'COMPLETED'),
                0
            ) AS overall_revenue,
            COUNT(DISTINCT os.order_id)
                FILTER (WHERE os.status = 'COMPLETED')
                AS completed_orders
        
        FROM order_summary os
    )

    SELECT
        o.order_id,
        o.order_datetime,
        o.customer_name,
        o.gender,
        o.product_name,
        o.product_type,
        o.quantity,
        o.unit_price,
        o.total_amount,
        o.status,
        s.overall_orders,
        s.overall_customers,
        s.overall_revenue,
        COALESCE(
            ROUND(
                s.overall_revenue / NULLIF(s.completed_orders, 0),
                2
            ),
            0
        )

    FROM order_summary o

    CROSS JOIN overall_summary s

    -- Sorting
    ORDER BY
        CASE
            WHEN p_sort_by = 'order_date'
            THEN o.order_datetime
        END DESC,

        CASE
            WHEN p_sort_by = 'total_amount'
            THEN o.total_amount
        END DESC,

        CASE
            WHEN p_sort_by = 'customer_name'
            THEN o.customer_name
        END ASC,

        CASE
            WHEN p_sort_by = 'status'
            THEN o.status
        END ASC,

        o.order_id DESC,
        o.product_id ASC;
END;
$$;


--
-- TOC entry 250 (class 1255 OID 83657)
-- Name: update_review(integer, integer, integer, text); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.update_review(IN p_member_id integer, IN p_review_id integer, IN p_rating integer, IN p_review_text text)
    LANGUAGE plpgsql
    AS $$
BEGIN
    --Validate member
    IF NOT EXISTS (
        SELECT 1
        FROM public.member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- Validate rating
    IF p_rating IS NULL
        OR p_rating NOT BETWEEN 1 AND 5 THEN

        RAISE EXCEPTION
            'Rating must be between 1 and 5.';
    END IF;

    -- Validate review Content
    IF p_review_text IS NULL
        OR TRIM(p_review_text) = '' THEN

        RAISE EXCEPTION
            'Review content cannot be empty.';
    END IF ;

    -- Update only reviews belonging to this member
    UPDATE public.review
    SET
        rating = p_rating,
        review_text = p_review_text,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_review_id
    AND member_id = p_member_id;

    -- Check whether a review was updated
    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Review does not exist or you are not authorized to update it.';
    END IF;
END;
$$;


--
-- TOC entry 232 (class 1259 OID 83929)
-- Name: comment; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.comment (
    id integer NOT NULL,
    review_id integer NOT NULL,
    member_id integer NOT NULL,
    parent_comment_id integer,
    comment_text text NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    is_deleted boolean DEFAULT false NOT NULL,
    CONSTRAINT chk_comment_text CHECK ((TRIM(BOTH FROM comment_text) <> ''::text)),
    CONSTRAINT chk_parent_comment CHECK ((parent_comment_id <> id))
);


--
-- TOC entry 231 (class 1259 OID 83928)
-- Name: comment_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.comment_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5096 (class 0 OID 0)
-- Dependencies: 231
-- Name: comment_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.comment_id_seq OWNED BY public.comment.id;


--
-- TOC entry 222 (class 1259 OID 83823)
-- Name: member; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.member (
    id integer NOT NULL,
    username character varying(50) NOT NULL,
    email character varying(50) NOT NULL,
    dob date NOT NULL,
    password character varying(255) NOT NULL,
    role integer NOT NULL,
    gender character(1) NOT NULL
);


--
-- TOC entry 221 (class 1259 OID 83822)
-- Name: member_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.member_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5097 (class 0 OID 0)
-- Dependencies: 221
-- Name: member_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.member_id_seq OWNED BY public.member.id;


--
-- TOC entry 220 (class 1259 OID 83815)
-- Name: member_role; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.member_role (
    id integer NOT NULL,
    name character varying(25)
);


--
-- TOC entry 219 (class 1259 OID 83814)
-- Name: member_role_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.member_role_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5098 (class 0 OID 0)
-- Dependencies: 219
-- Name: member_role_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.member_role_id_seq OWNED BY public.member_role.id;


--
-- TOC entry 224 (class 1259 OID 83846)
-- Name: product; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product (
    id integer NOT NULL,
    name character varying(255),
    description text,
    unit_price numeric NOT NULL,
    stock_quantity numeric DEFAULT 0 NOT NULL,
    country character varying(100),
    product_type character varying(50),
    image_url character varying(255) DEFAULT '/images/product.png'::character varying,
    manufactured_on timestamp without time zone
);


--
-- TOC entry 223 (class 1259 OID 83845)
-- Name: product_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.product_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5099 (class 0 OID 0)
-- Dependencies: 223
-- Name: product_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.product_id_seq OWNED BY public.product.id;


--
-- TOC entry 230 (class 1259 OID 83897)
-- Name: review; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.review (
    id integer NOT NULL,
    member_id integer NOT NULL,
    product_id integer NOT NULL,
    rating integer NOT NULL,
    review_text text NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_review_rating CHECK (((rating >= 1) AND (rating <= 5))),
    CONSTRAINT chk_review_text CHECK ((TRIM(BOTH FROM review_text) <> ''::text))
);


--
-- TOC entry 229 (class 1259 OID 83896)
-- Name: review_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.review_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5100 (class 0 OID 0)
-- Dependencies: 229
-- Name: review_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.review_id_seq OWNED BY public.review.id;


--
-- TOC entry 226 (class 1259 OID 83860)
-- Name: sale_order; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sale_order (
    id integer NOT NULL,
    member_id integer,
    order_datetime timestamp without time zone NOT NULL,
    status character varying(10)
);


--
-- TOC entry 225 (class 1259 OID 83859)
-- Name: sale_order_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.sale_order_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5101 (class 0 OID 0)
-- Dependencies: 225
-- Name: sale_order_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.sale_order_id_seq OWNED BY public.sale_order.id;


--
-- TOC entry 228 (class 1259 OID 83874)
-- Name: sale_order_item; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sale_order_item (
    id integer NOT NULL,
    sale_order_id integer NOT NULL,
    product_id integer NOT NULL,
    quantity numeric NOT NULL
);


--
-- TOC entry 227 (class 1259 OID 83873)
-- Name: sale_order_item_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.sale_order_item_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5102 (class 0 OID 0)
-- Dependencies: 227
-- Name: sale_order_item_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.sale_order_item_id_seq OWNED BY public.sale_order_item.id;


--
-- TOC entry 4906 (class 2604 OID 83932)
-- Name: comment id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comment ALTER COLUMN id SET DEFAULT nextval('public.comment_id_seq'::regclass);


--
-- TOC entry 4897 (class 2604 OID 83826)
-- Name: member id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member ALTER COLUMN id SET DEFAULT nextval('public.member_id_seq'::regclass);


--
-- TOC entry 4896 (class 2604 OID 83818)
-- Name: member_role id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member_role ALTER COLUMN id SET DEFAULT nextval('public.member_role_id_seq'::regclass);


--
-- TOC entry 4898 (class 2604 OID 83849)
-- Name: product id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product ALTER COLUMN id SET DEFAULT nextval('public.product_id_seq'::regclass);


--
-- TOC entry 4903 (class 2604 OID 83900)
-- Name: review id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review ALTER COLUMN id SET DEFAULT nextval('public.review_id_seq'::regclass);


--
-- TOC entry 4901 (class 2604 OID 83863)
-- Name: sale_order id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sale_order ALTER COLUMN id SET DEFAULT nextval('public.sale_order_id_seq'::regclass);


--
-- TOC entry 4902 (class 2604 OID 83877)
-- Name: sale_order_item id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sale_order_item ALTER COLUMN id SET DEFAULT nextval('public.sale_order_item_id_seq'::regclass);


--
-- TOC entry 4932 (class 2606 OID 83946)
-- Name: comment comment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comment
    ADD CONSTRAINT comment_pkey PRIMARY KEY (id);


--
-- TOC entry 4916 (class 2606 OID 83839)
-- Name: member member_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member
    ADD CONSTRAINT member_email_key UNIQUE (email);


--
-- TOC entry 4918 (class 2606 OID 83835)
-- Name: member member_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member
    ADD CONSTRAINT member_pkey PRIMARY KEY (id);


--
-- TOC entry 4914 (class 2606 OID 83821)
-- Name: member_role member_role_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member_role
    ADD CONSTRAINT member_role_pkey PRIMARY KEY (id);


--
-- TOC entry 4920 (class 2606 OID 83837)
-- Name: member member_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member
    ADD CONSTRAINT member_username_key UNIQUE (username);


--
-- TOC entry 4922 (class 2606 OID 83858)
-- Name: product product_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product
    ADD CONSTRAINT product_pkey PRIMARY KEY (id);


--
-- TOC entry 4928 (class 2606 OID 83915)
-- Name: review review_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review
    ADD CONSTRAINT review_pkey PRIMARY KEY (id);


--
-- TOC entry 4926 (class 2606 OID 83885)
-- Name: sale_order_item sale_order_item_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sale_order_item
    ADD CONSTRAINT sale_order_item_pkey PRIMARY KEY (id);


--
-- TOC entry 4924 (class 2606 OID 83867)
-- Name: sale_order sale_order_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sale_order
    ADD CONSTRAINT sale_order_pkey PRIMARY KEY (id);


--
-- TOC entry 4934 (class 2606 OID 83948)
-- Name: comment uq_comment_id_review; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comment
    ADD CONSTRAINT uq_comment_id_review UNIQUE (id, review_id);


--
-- TOC entry 4930 (class 2606 OID 83917)
-- Name: review uq_member_product_review; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review
    ADD CONSTRAINT uq_member_product_review UNIQUE (member_id, product_id);


--
-- TOC entry 4941 (class 2606 OID 83954)
-- Name: comment fk_comment_member; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comment
    ADD CONSTRAINT fk_comment_member FOREIGN KEY (member_id) REFERENCES public.member(id);


--
-- TOC entry 4942 (class 2606 OID 83949)
-- Name: comment fk_comment_review; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comment
    ADD CONSTRAINT fk_comment_review FOREIGN KEY (review_id) REFERENCES public.review(id) ON DELETE CASCADE;


--
-- TOC entry 4935 (class 2606 OID 83840)
-- Name: member fk_member_role_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member
    ADD CONSTRAINT fk_member_role_id FOREIGN KEY (role) REFERENCES public.member_role(id);


--
-- TOC entry 4943 (class 2606 OID 83959)
-- Name: comment fk_parent_comment; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comment
    ADD CONSTRAINT fk_parent_comment FOREIGN KEY (parent_comment_id, review_id) REFERENCES public.comment(id, review_id);


--
-- TOC entry 4939 (class 2606 OID 83918)
-- Name: review fk_review_member; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review
    ADD CONSTRAINT fk_review_member FOREIGN KEY (member_id) REFERENCES public.member(id);


--
-- TOC entry 4940 (class 2606 OID 83923)
-- Name: review fk_review_product; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review
    ADD CONSTRAINT fk_review_product FOREIGN KEY (product_id) REFERENCES public.product(id);


--
-- TOC entry 4937 (class 2606 OID 83891)
-- Name: sale_order_item fk_sale_order_item_product; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sale_order_item
    ADD CONSTRAINT fk_sale_order_item_product FOREIGN KEY (product_id) REFERENCES public.product(id);


--
-- TOC entry 4938 (class 2606 OID 83886)
-- Name: sale_order_item fk_sale_order_item_sale_order; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sale_order_item
    ADD CONSTRAINT fk_sale_order_item_sale_order FOREIGN KEY (sale_order_id) REFERENCES public.sale_order(id);


--
-- TOC entry 4936 (class 2606 OID 83868)
-- Name: sale_order fk_sale_order_member; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sale_order
    ADD CONSTRAINT fk_sale_order_member FOREIGN KEY (member_id) REFERENCES public.member(id);


-- Completed on 2026-12-29 16:37:43

--
-- PostgreSQL database dump complete
--

\unrestrict hIyyMNbKy2nx670WQ9uOEzAq5Nzwv5LhDGI1jtgVXqXvozbiEpBCVbZW340S3aR

