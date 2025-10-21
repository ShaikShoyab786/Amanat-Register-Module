--transactions table

CREATE TABLE transactions (
    id SERIAL PRIMARY KEY,
    membership_id VARCHAR(50) NOT NULL,
    type VARCHAR(10) NOT NULL,       -- 'deposit' or 'withdraw'
    amount NUMERIC(12,2) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

--added balance column in users table

ALTER TABLE users
ADD COLUMN balance NUMERIC(12,2) DEFAULT 0;

--updates in table

ALTER TABLE users
ADD COLUMN balance NUMERIC(12,2) DEFAULT 0;

UPDATE users
SET membership_id = NULL
WHERE membership_id ~ '^(0+(\.0+)?)$';

UPDATE users u
SET balance = COALESCE((
  SELECT SUM(CASE WHEN type='deposit' THEN amount
                  WHEN type='withdraw' THEN -amount
                  ELSE 0 END)
  FROM transactions t
  WHERE t.membership_id = u.membership_id
), 0)
WHERE u.membership_id = '122023101448';

UPDATE users u
SET balance = COALESCE((
  SELECT SUM(CASE WHEN type='deposit' THEN amount
                  WHEN type='withdraw' THEN -amount
                  ELSE 0 END)
  FROM transactions t
  WHERE t.membership_id = u.membership_id
), 0)
WHERE u.membership_id IS NOT NULL;
