CREATE TABLE intake_slips (
    reference text PRIMARY KEY CHECK (reference ~ '^[A-Z][A-Z0-9-]{2,23}$'),
    count integer NOT NULL CHECK (count BETWEEN 1 AND 99)
);
