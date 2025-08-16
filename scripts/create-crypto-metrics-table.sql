-- Create table for storing crypto metrics data
CREATE TABLE IF NOT EXISTS crypto_metrics (
  id SERIAL PRIMARY KEY,
  symbol VARCHAR(10) NOT NULL,
  metric_type VARCHAR(20) NOT NULL,
  value DECIMAL(10, 6) NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(symbol, metric_type, timestamp)
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_crypto_metrics_symbol_type_timestamp 
ON crypto_metrics(symbol, metric_type, timestamp DESC);
