// Single-statement compare-and-swap. D1's SQL trigger records the revision atomically.
const parse=row=>row?JSON.parse(row.document):null;
export async function getArticle(db,id){
  return parse(await db.prepare('SELECT document FROM editorial_articles WHERE id=?').bind(id).first());
}
export async function listArticles(db){
  const r=await db.prepare('SELECT document FROM editorial_articles ORDER BY release_at DESC,id LIMIT 200').all();
  return r.results.map(parse);
}
export async function listRevisions(db,id){
  const r=await db.prepare('SELECT document FROM editorial_revisions WHERE article_id=? ORDER BY version DESC LIMIT 100').bind(id).all();
  return r.results.map(parse);
}
export async function insertArticle(db,a){
  const r=await db.prepare('INSERT INTO editorial_articles(id,version,status,release_at,document) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING')
    .bind(a.id,a.version,a.status,a.releaseAt,JSON.stringify(a)).run();
  return r.meta.changes===1;
}
export async function saveArticle(db,previous,next){
  if(next.id!==previous.id||next.version!==previous.version+1)throw Error('Version invalide');
  const r=await db.prepare('UPDATE editorial_articles SET version=?,status=?,release_at=?,document=? WHERE id=? AND version=?')
    .bind(next.version,next.status,next.releaseAt,JSON.stringify(next),next.id,previous.version).run();
  return r.meta.changes===1;
}
export async function listActive(db){
  const r=await db.prepare("SELECT document FROM editorial_articles WHERE status IN ('scheduled','correction-ready') ORDER BY release_at,id LIMIT 100").all();
  return r.results.map(parse);
}
