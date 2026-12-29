-- ============================================
-- CREATE DATABASE (run separately in psql)
-- ============================================
-- CREATE DATABASE ecommerce;

-- ============================================
-- DROP EXISTING TABLES (for clean setup)
-- ============================================

DROP TABLE IF EXISTS public.sale_order_item CASCADE;
DROP TABLE IF EXISTS public.sale_order CASCADE;
DROP TABLE IF EXISTS public.member CASCADE;
DROP TABLE IF EXISTS public.member_role CASCADE;
DROP TABLE IF EXISTS public.product CASCADE;
DROP TABLE IF EXISTS public.comment CASCADE;
DROP TABLE IF EXISTS public.review CASCADE;
DROP FUNCTION IF EXISTS public.get_comments(INTEGER);

-- ============================================
-- CREATE TABLES (Pre-existing schema)
-- ============================================

CREATE TABLE public.member_role (
    id SERIAL PRIMARY KEY,
    name CHARACTER VARYING(25)
);

CREATE TABLE public.member (
    id SERIAL PRIMARY KEY,
    username CHARACTER VARYING(50) NOT NULL UNIQUE,
    email CHARACTER VARYING(50) NOT NULL UNIQUE,
    dob DATE NOT NULL,
    password CHARACTER VARYING(255) NOT NULL,
    role INTEGER NOT NULL,
    gender CHARACTER(1) NOT NULL,
    CONSTRAINT fk_member_role_id FOREIGN KEY (role) REFERENCES public.member_role(id)
);

CREATE TABLE public.product (
    id SERIAL PRIMARY KEY,
    name CHARACTER VARYING(255),
    description TEXT,
    unit_price NUMERIC NOT NULL,
    stock_quantity NUMERIC DEFAULT 0 NOT NULL,
    country CHARACTER VARYING(100),
    product_type CHARACTER VARYING(50),
    image_url CHARACTER VARYING(255) DEFAULT '/images/product.png',
    manufactured_on TIMESTAMP WITHOUT TIME ZONE
);

CREATE TABLE public.sale_order (
    id SERIAL PRIMARY KEY,
    member_id INTEGER,
    order_datetime TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    status CHARACTER VARYING(10),
    CONSTRAINT fk_sale_order_member FOREIGN KEY (member_id) REFERENCES public.member(id)
);

CREATE TABLE public.sale_order_item (
    id SERIAL PRIMARY KEY,
    sale_order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity NUMERIC NOT NULL,
    CONSTRAINT fk_sale_order_item_sale_order FOREIGN KEY (sale_order_id) REFERENCES public.sale_order(id),
    CONSTRAINT fk_sale_order_item_product FOREIGN KEY (product_id) REFERENCES public.product(id)
);

CREATE TABLE public.review (
    id SERIAL PRIMARY KEY,
    member_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    rating INTEGER NOT NULL,
    review_text TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_review_member
        FOREIGN KEY (member_id)
        REFERENCES public.member(id),

    CONSTRAINT fk_review_product
        FOREIGN KEY (product_id)
        REFERENCES public.product(id),

    CONSTRAINT chk_review_rating
        CHECK (rating BETWEEN 1 AND 5),

    CONSTRAINT chk_review_text
        CHECK (TRIM(review_text) <> ''),

    CONSTRAINT uq_member_product_review
        UNIQUE (member_id, product_id)
);

-- Create Table for comment
CREATE TABLE public.comment (
    id SERIAL PRIMARY KEY,
    review_id INTEGER NOT NULL,
    member_id INTEGER NOT NULL,
    parent_comment_id INTEGER,
    comment_text TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,

    CONSTRAINT fk_comment_review
        FOREIGN KEY (review_id)
        REFERENCES public.review(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_comment_member
        FOREIGN KEY (member_id)
        REFERENCES public.member(id),

    CONSTRAINT uq_comment_id_review
        UNIQUE (id, review_id),

    CONSTRAINT fk_parent_comment
        FOREIGN KEY (parent_comment_id, review_id)
        REFERENCES public.comment(id, review_id),

    CONSTRAINT chk_comment_text
        CHECK (TRIM(comment_text) <> ''),

    CONSTRAINT chk_parent_comment
        CHECK (parent_comment_id <> id)
);

-- Stored Procedure: create_review
CREATE OR REPLACE PROCEDURE public.create_review(
    p_member_id INTEGER,
    p_product_id INTEGER,
    p_rating INTEGER,
    p_review_text TEXT
)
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

-- Function: get_reviewble_products
CREATE OR REPLACE FUNCTION public.get_reviewable_products(
    p_member_id INTEGER
)
RETURNS TABLE (
    id INTEGER,
    name VARCHAR(255)
)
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

-- Function: get_reviews
CREATE OR REPLACE FUNCTION public.get_reviews(
    p_member_id INTEGER
)
RETURNS TABLE (
    review_id INTEGER,
    product_id INTEGER,
    product_name VARCHAR(255),
    rating INTEGER,
    review_text TEXT,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
)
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

-- Stored Procedure: delete_review
CREATE OR REPLACE PROCEDURE public.delete_review(
    p_member_id INTEGER,
    p_review_id INTEGER
)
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

-- Stored Procedure: update_review
CREATE OR REPLACE PROCEDURE public.update_review(
    p_member_id INTEGER,
    p_review_id INTEGER,
    p_rating INTEGER,
    p_review_text TEXT
)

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

-- Stored Procedure: create_comment
CREATE OR REPLACE PROCEDURE public.create_comment(
    p_member_id INTEGER,
    p_review_id INTEGER,
    p_comment_text TEXT,
    p_parent_comment_id INTEGER DEFAULT NULL
)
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

-- read comment
CREATE OR REPLACE FUNCTION public.get_comments(
    p_review_id INTEGER
)
RETURNS TABLE (
    comment_id INTEGER,
    review_id INTEGER,
    member_id INTEGER,
    member_username VARCHAR,
    parent_comment_id INTEGER,
    parent_username VARCHAR,
    comment_text TEXT,
    created_at TIMESTAMP,
    is_deleted BOOLEAN
)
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

CREATE OR REPLACE PROCEDURE public.delete_comment(
        p_member_id INTEGER,
        p_comment_id INTEGER
)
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

CREATE OR REPLACE FUNCTION public.get_sale_order_summary(
    p_start_date DATE DEFAULT NULL,
    p_end_date DATE DEFAULT NULL,
    p_product_type VARCHAR DEFAULT NULL,
    p_gender VARCHAR DEFAULT NULL,
    p_status VARCHAR DEFAULT NULL,
    p_sort_by VARCHAR DEFAULT 'order_date'
)
RETURNS TABLE (
    order_id INTEGER,
    order_datetime TIMESTAMP,
    customer_name VARCHAR,
    gender VARCHAR,
    product_name VARCHAR,
    product_type VARCHAR,
    quantity NUMERIC,
    unit_price NUMERIC,
    total_amount NUMERIC,
    status VARCHAR,
    overall_orders BIGINT,
    overall_customers BIGINT,
    overall_revenue NUMERIC,
    overall_avg_order_value NUMERIC
)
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

CREATE OR REPLACE FUNCTION public.get_product_rating_summary()
RETURNS TABLE (
    product_id INTEGER,
    average_rating NUMERIC,
    review_count BIGINT
)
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