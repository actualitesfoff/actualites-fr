import { auditPublic, checkGoogle } from '../lib/suivi-seo.mjs';
try {
  const mode = process.argv[2] || 'public';
  if (!['public','google','submit'].includes(mode)) throw Error('Mode inconnu');
  const result = mode==='public' ? {lines:await auditPublic(), problems:0} :
    await checkGoogle({token:process.env.GSC_ACCESS_TOKEN,submit:mode==='submit'});
  for (const line of result.lines) console.log(line);
  if (result.problems) process.exitCode = 1;
} catch (error) {
  console.error('Contrôle SEO interrompu :',process.env.GSC_ACCESS_TOKEN && !/^HTTP \d{3} sur \/webmasters\//.test(error.message)
    ? 'vérifier le jeton, les droits et les réponses HTTP/XML.' : error.message.slice(0,200));
  process.exitCode = 1;
}
