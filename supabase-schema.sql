-- ============================================================
-- AI Pulse for Pawan – Supabase Database Schema
-- Run this SQL in your Supabase project → SQL Editor → New query
-- ============================================================

CREATE TABLE IF NOT EXISTS feedbacks (
  id                  TEXT PRIMARY KEY,
  fingerprint         TEXT NOT NULL,
  submitted_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Section 1: Basic Details
  name                TEXT,
  email               TEXT,
  role                TEXT NOT NULL,

  -- Section 2: Overall Rating (1–5)
  overall_rating      SMALLINT NOT NULL CHECK (overall_rating BETWEEN 1 AND 5),

  -- Section 3: Quick Ratings (0 = not rated, 1–5 rated)
  content_quality     SMALLINT DEFAULT 0 CHECK (content_quality BETWEEN 0 AND 5),
  speaker_delivery    SMALLINT DEFAULT 0 CHECK (speaker_delivery BETWEEN 0 AND 5),
  hands_on_demo       SMALLINT DEFAULT 0 CHECK (hands_on_demo BETWEEN 0 AND 5),
  topic_relevance     SMALLINT DEFAULT 0 CHECK (topic_relevance BETWEEN 0 AND 5),
  overall_satisfaction SMALLINT DEFAULT 0 CHECK (overall_satisfaction BETWEEN 0 AND 5),

  -- Section 4: One-click Questions
  was_useful          TEXT,
  would_recommend     TEXT,
  duration_feedback   TEXT,

  -- Section 5: Favorite Topics (stored as JSON array)
  favorite_topics     JSONB DEFAULT '[]'::jsonb,

  -- Section 6: Suggestions
  suggestions         TEXT
);

-- Enable Row Level Security
ALTER TABLE feedbacks ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can INSERT (submit feedback)
CREATE POLICY "Allow public insert" ON feedbacks
  FOR INSERT WITH CHECK (true);

-- Policy: Only authenticated users (admin) can SELECT
CREATE POLICY "Allow authenticated select" ON feedbacks
  FOR SELECT USING (auth.role() = 'authenticated');

-- ⚠️  For demo/development – allows anonymous read too.
-- REMOVE this policy in production and use the one above.
CREATE POLICY "Allow anon select (dev only)" ON feedbacks
  FOR SELECT USING (true);

-- Optional: Index for faster date-based queries
CREATE INDEX IF NOT EXISTS feedbacks_submitted_at_idx ON feedbacks (submitted_at DESC);
