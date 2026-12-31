-- Base dédiée uniquement. Aucun secret ou adresse privée dans les documents.
CREATE TABLE IF NOT EXISTS editorial_articles (
  id TEXT PRIMARY KEY,
  version INTEGER NOT NULL CHECK(version >= 1),
  status TEXT NOT NULL CHECK(status IN ('scheduled','held','ready','published','correction-ready')),
  release_at TEXT NOT NULL,
  document TEXT NOT NULL CHECK(json_valid(document)),
  CHECK(json_extract(document,'$.id') = id),
  CHECK(json_extract(document,'$.version') = version),
  CHECK(json_extract(document,'$.status') = status)
);
CREATE INDEX IF NOT EXISTS editorial_queue ON editorial_articles(status,release_at);
CREATE TABLE IF NOT EXISTS editorial_revisions (
  article_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  document TEXT NOT NULL CHECK(json_valid(document)),
  PRIMARY KEY(article_id, version)
);
CREATE TRIGGER IF NOT EXISTS editorial_initial AFTER INSERT ON editorial_articles BEGIN
  INSERT INTO editorial_revisions VALUES(NEW.id,NEW.version,NEW.document);
END;
CREATE TRIGGER IF NOT EXISTS editorial_append AFTER UPDATE ON editorial_articles BEGIN
  INSERT INTO editorial_revisions VALUES(NEW.id,NEW.version,NEW.document);
END;
CREATE TRIGGER IF NOT EXISTS editorial_monotonic BEFORE UPDATE ON editorial_articles
WHEN NEW.id <> OLD.id OR NEW.version <> OLD.version + 1 BEGIN
  SELECT RAISE(ABORT,'invalid revision');
END;
CREATE TRIGGER IF NOT EXISTS editorial_revision_no_update BEFORE UPDATE ON editorial_revisions BEGIN
  SELECT RAISE(ABORT,'revision immutable');
END;
CREATE TRIGGER IF NOT EXISTS editorial_revision_no_delete BEFORE DELETE ON editorial_revisions BEGIN
  SELECT RAISE(ABORT,'revision immutable');
END;
