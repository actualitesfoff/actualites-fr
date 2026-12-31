// Pages institutionnelles et juridiques, et formulaire de contact. Textes fixes, sans adresse e-mail.
// Lois citées, lues dans leur texte officiel : LGPD (Lei 13.709/2018) et direito de resposta (Lei 13.188/2015).
import { cards, cover, layout, section } from './base.mjs';
import { icon } from './icones.mjs';
import { esc } from './formatos.mjs';

const DATE = '28 de dezembro de 2026';
const LGPD = '<a href="https://planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm">LGPD, Lei 13.709/2018</a>';
const RESPOSTA = '<a href="https://planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13188.htm">Lei 13.188/2015</a>';
const form = (subject, text) => `<a href="/contato?assunto=${subject}">${text}</a>`;
const list = items => `<ul class="lista">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const ADDRESS = 'DeepSci Labs LLC, 5830 E 2nd St, Suite 7000, Casper, WY 82609, Estados Unidos (registro nº 2025-001763387 no estado de Wyoming)';

// group : colonne du pied de page. photo : fond d'ambiance de l'en-tête.
export const LEGAL = [
  { id: 'sobre', group: 'casa', name: 'Quem somos', photo: 'baia', title: 'Quem somos: o que é o Webjornal e quem publica', lead: 'O Webjornal transforma documentos oficiais em páginas que qualquer pessoa consegue ler.',
    body: [['O que fazemos', '<p>Mostramos quem compra e quem vende ações por dentro das empresas brasileiras: controladores, conselheiros e diretores. Em volta disso, reunimos os resultados, os acionistas, a remuneração e os comunicados de cada companhia, sempre com a fonte.</p>'],
      ['Para quem', '<p>Para quem investe, assessora, pesquisa ou escreve sobre empresas e prefere partir do documento, não do boato.</p>'],
      ['Quem publica', `<p>${ADDRESS}. O site é independente: não tem vínculo com a CVM, a B3, a SEC nem com as companhias citadas.</p>`],
      ['Equipe editorial', '<p><a href="https://www.linkedin.com/in/pierre-thoney-31047b24/">Pierre Thoney</a> exerce a supervisão editorial do grupo. <a href="https://www.linkedin.com/in/max-wog-71197710a/">Max Wog</a> integra a equipe editorial da DeepSci Labs. Essas funções gerais não implicam autoria ou revisão individual de cada publicação. As contribuições individuais são identificadas quando documentadas.</p>'],
      ['Como é feito', '<p>As páginas de dados são geradas automaticamente a partir de arquivos públicos. Veja a <a href="/metodologia">metodologia</a>, as <a href="/fontes-e-licencas">fontes e licenças</a> e o <a href="/automacao-e-ia">uso de automação e inteligência artificial</a>.</p>'],
      ['Fale com a gente', '<p>Todo contato passa pelo <a href="/contato">formulário</a>, que gera um número de protocolo.</p>']] },
  { id: 'metodologia', group: 'casa', name: 'Metodologia', photo: 'paulista', title: 'Metodologia: como os números são calculados', lead: 'O que entra na conta, o que fica fora e onde pode haver erro.',
    body: [['Compras e vendas', '<p>Contamos as compras e vendas à vista de ações e units da própria companhia, inclusive em ofertas públicas. Ficam fora os planos de remuneração, empréstimos, derivativos, doações e operações com títulos de outras empresas. Quando um formulário é corrigido, só a última versão vale.</p>'],
      ['Grupos, não pessoas', '<p>A CVM publica o movimento por grupo: controladores, conselho de administração, diretoria, conselho fiscal. O nome de quem negociou não aparece. Já o formulário 4 da SEC, usado por empresas registradas nos Estados Unidos, traz nome e cargo. As duas fontes nunca são somadas.</p>'],
      ['Preços em verificação', '<p>Um preço mais de cinco vezes acima ou abaixo dos demais do mesmo mês, ou vinte vezes fora do habitual do ano, é mostrado com um aviso e fica fora dos totais. Não corrigimos o documento por conta própria.</p>'],
      ['Mês de referência', '<p>As companhias entregam o formulário até dez dias depois do fim do mês. Por isso, a página inicial mostra o último mês com entregas suficientes. Um mês ainda incompleto traz um aviso.</p>'],
      ['Resultados', '<p>Receita, lucro e patrimônio vêm das demonstrações entregues à CVM (DFP e ITR), consolidadas quando existem. Se um ano foi reapresentado, vale o documento mais recente. Só mostramos exercícios de doze meses e trimestres de três meses.</p>'],
      ['Acionistas e remuneração', '<p>Vêm do formulário de referência. Citamos pelo nome apenas empresas, fundos e órgãos públicos com controle ou com 5% ou mais de uma classe de ações. As pessoas físicas são somadas, sem nome. A remuneração média é o total do órgão dividido pelo número médio de membros remunerados.</p>'],
      ['Setores', '<p>O setor vem do cadastro da CVM, com ramos próximos reunidos para facilitar a comparação.</p>'],
      ['Limites', '<p>Um erro da própria companhia pode passar pelos nossos filtros. Os preços históricos não são ajustados por desdobramentos ou grupamentos. O documento oficial sempre prevalece.</p>']] },
  { id: 'fontes-e-licencas', group: 'casa', name: 'Fontes e licenças', photo: 'cidade', title: 'Fontes e licenças dos dados', lead: 'De onde vem cada número, e o que você pode fazer com ele.',
    body: [['CVM, Portal Dados Abertos', `<p>Dados de companhias abertas sob a licença <a href="https://opendatacommons.org/licenses/odbl/1-0/">Open Database License (ODbL) 1.0</a>:</p>${list([
      '<a href="https://dados.cvm.gov.br/dataset/cia_aberta-doc-vlmo">Valores mobiliários negociados e detidos (VLMO)</a>: compras, vendas e posições dos grupos internos',
      '<a href="https://dados.cvm.gov.br/dataset/cia_aberta-doc-dfp">Demonstrações financeiras padronizadas (DFP)</a> e <a href="https://dados.cvm.gov.br/dataset/cia_aberta-doc-itr">informações trimestrais (ITR)</a>: receita, resultado e patrimônio',
      '<a href="https://dados.cvm.gov.br/dataset/cia_aberta-doc-fre">Formulário de referência (FRE)</a>: capital, acionistas e remuneração',
      '<a href="https://dados.cvm.gov.br/dataset/cia_aberta-doc-ipe">Informações periódicas e eventuais (IPE)</a>: fatos relevantes, comunicados e avisos',
      'Cadastro de companhias e formulário cadastral (FCA): setor e códigos de negociação'])}`],
      ['SEC EDGAR', '<p>Formulários 4 entregues à Securities and Exchange Commission, consultados no <a href="https://www.sec.gov/edgar/search/">sistema EDGAR</a>.</p>'],
      ['Nossa base derivada', '<p>Os totais por empresa, mês e grupo estão no arquivo <a href="/dados.json">dados.json</a>, sob a mesma licença ODbL. Você pode copiar, adaptar e redistribuir, desde que cite a CVM e o Webjornal e mantenha a licença nas bases derivadas.</p>'],
      ['Sem endosso', '<p>A CVM e a SEC não revisam nem aprovam este site.</p>']] },
  { id: 'politica-editorial', group: 'casa', name: 'Política editorial', photo: 'patio', title: 'Política editorial', lead: 'As regras que seguimos antes de publicar.',
    body: [['Documento primeiro', '<p>Nenhum número, nome ou operação aparece sem uma fonte oficial e datada. Quando a coleta falha, mantemos a versão anterior com a data dela.</p>'],
      ['Descrever, não acusar', '<p>Uma compra ou venda declarada é um fato permitido por lei. Não sugerimos irregularidade, intenção ou uso de informação privilegiada, e avisamos quando o documento não informa o motivo.</p>'],
      ['Não recomendar', '<p>Não indicamos comprar, vender ou manter ações, não damos preço-alvo e não prevemos resultados.</p>'],
      ['Respeitar as pessoas', '<p>Publicamos somente o nome, a função e a operação que constam da declaração pública. Nunca publicamos CPF, endereço, telefone, data de nascimento ou dados da família.</p>'],
      ['Corrigir rápido', '<p>Um erro confirmado é corrigido na própria página. Veja <a href="/correcoes">como pedir uma correção</a>.</p>'],
      ['Independência', '<p>Nenhuma companhia citada paga, aprova ou revisa o conteúdo. Veja <a href="/publicidade-e-conflitos">publicidade e conflitos de interesse</a>.</p>']] },
  { id: 'automacao-e-ia', group: 'casa', name: 'Automação e IA', photo: 'paulista', title: 'Uso de automação e inteligência artificial', lead: 'O que é feito por programas, e o que isso muda para você.',
    body: [['Números e textos de dados', '<p>Os valores, rankings e frases das páginas de empresas, setores e meses são calculados por um programa com regras fixas, aplicado aos arquivos oficiais. Nenhum modelo de linguagem escolhe ou estima esses números.</p>'],
      ['Textos fixos e código', '<p>Os guias, o glossário, as páginas institucionais e o código do site foram preparados com auxílio de inteligência artificial, a partir das fontes citadas.</p>'],
      ['Imagens', '<p>As fotos e os vídeos são registros reais de bancos de imagens, não imagens geradas por inteligência artificial. Veja os <a href="/creditos">créditos</a>.</p>'],
      ['Decisões', '<p>Não criamos perfis de visitantes e não tomamos decisões automatizadas sobre pessoas.</p>'],
      ['Se algo parecer errado', `<p>${form('correcao', 'Avise pelo formulário')} com o link da página. O documento oficial é a referência para resolver a dúvida.</p>`]] },
  { id: 'publicidade-e-conflitos', group: 'casa', name: 'Publicidade e conflitos', photo: 'cidade', title: 'Publicidade e conflitos de interesse', lead: 'Quem paga, quem não paga e como você saberia.',
    body: [['Hoje', `<p>Em ${DATE}, o site não tem anúncios, links de afiliados, conteúdo patrocinado nem assinatura.</p>`],
      ['Se isso mudar', '<p>Todo espaço pago será identificado como publicidade, separado do conteúdo, e esta página será atualizada antes. Um anunciante não poderá mudar rankings, textos ou dados.</p>'],
      ['Companhias citadas', '<p>Não recebemos pagamento das companhias que aparecem no site para incluir, retirar ou alterar informações.</p>'],
      ['Propostas comerciais', `<p>Use o ${form('parceria', 'formulário, assunto Parcerias e publicidade')}.</p>`]] },
  { id: 'correcoes', group: 'ajuda', name: 'Correções', photo: 'patio', title: 'Correções: como apontar um erro', lead: 'Viu um número estranho? Conte para nós em dois minutos.',
    body: [['O que enviar', `<p>Abra o ${form('correcao', 'formulário de correção')} com:</p>${list(['o link da página', 'o trecho ou número que parece errado', 'o que seria correto e, se possível, o documento oficial'])}`],
      ['O que acontece depois', '<p>Comparamos a página com o documento oficial. Se o erro for nosso, corrigimos a página. Se estiver no documento, a correção precisa ser feita pela companhia junto à CVM ou à SEC, e a página acompanha a nova versão.</p>'],
      ['Você é a pessoa ou a empresa citada?', `<p>Além da correção, a lei brasileira prevê o <a href="/direito-de-resposta">direito de resposta</a>. Para dados pessoais, veja <a href="/seus-direitos">os seus direitos</a>.</p>`]] },
  { id: 'direito-de-resposta', group: 'ajuda', name: 'Direito de resposta', photo: 'baia', title: 'Direito de resposta', lead: 'Se uma publicação ofendeu a sua honra, reputação, imagem ou marca, você pode responder.',
    body: [['O que diz a lei', `<p>A ${RESPOSTA} garante ao ofendido, pessoa ou empresa, resposta ou retificação gratuita e proporcional ao agravo.</p>`],
      ['Prazo', '<p>O direito deve ser exercido em até 60 dias, contados da divulgação da matéria. A lei prevê o pedido por correspondência com aviso de recebimento, enviada diretamente ao veículo.</p>'],
      ['Como pedir aqui', `<p>Envie o pedido pelo ${form('resposta', 'formulário, assunto Direito de resposta')}, com o link da página, o trecho contestado e o texto da resposta. É o caminho mais rápido, mas não substitui a forma prevista em lei. Para a via formal, escreva para ${ADDRESS}.</p>`],
      ['Uma correção não elimina o direito', '<p>Segundo a lei, a retratação ou retificação espontânea não impede o exercício do direito de resposta nem prejudica uma ação de reparação.</p>']] },
  { id: 'acessibilidade', group: 'ajuda', name: 'Acessibilidade', photo: 'patio', title: 'Acessibilidade', lead: 'Informação pública precisa caber em todas as telas e funcionar para todas as pessoas.',
    body: [['O que já existe', list(['navegação completa pelo teclado, com foco visível e atalho para o conteúdo', 'textos alternativos nas imagens que informam e ícones decorativos ocultos para leitores de tela', 'gráficos sempre acompanhados do valor em texto', 'animações e vídeos desligados quando o seu aparelho pede menos movimento, e um botão para pausar', 'páginas de dados que funcionam sem JavaScript'])],
      ['O que ainda falta', '<p>Usamos as diretrizes WCAG 2.2, nível AA, como referência, mas o site ainda não passou por uma auditoria externa. Tabelas largas exigem rolagem lateral no celular.</p>'],
      ['Encontrou uma barreira?', `<p>${form('acessibilidade', 'Conte pelo formulário')} qual página, qual aparelho e qual tecnologia assistiva você usa.</p>`]] },
  { id: 'seguranca', group: 'ajuda', name: 'Segurança', photo: 'paulista', title: 'Segurança e comunicação de falhas', lead: 'Como protegemos o site, e como avisar se você encontrar uma falha.',
    body: [['Medidas em uso', list(['conexão cifrada em todas as páginas', 'nenhum script, fonte ou imagem carregado de outros sites', 'nenhuma conta de usuário nem senha a proteger', 'limite de envios no formulário e exclusão das mensagens após doze meses'])],
      ['Avisar uma falha', `<p>Use o ${form('seguranca', 'formulário, assunto Segurança do site')}. Descreva o endereço, os passos e o impacto. Não acesse dados de terceiros, não interrompa o serviço e dê um prazo razoável antes de divulgar.</p>`],
      ['Cuidado com golpes', '<p>O Webjornal não vende investimentos, não administra dinheiro, não tem grupo de mensagens com dicas e não pede senhas, documentos ou transferências. Se alguém fizer isso em nosso nome, é golpe.</p>'],
      ['Recompensa', '<p>Não há programa de recompensa em dinheiro.</p>']] },
  { id: 'aviso-legal', group: 'legal', name: 'Aviso ao investidor', photo: 'cidade', title: 'Aviso ao investidor: informação, não recomendação', lead: 'Leia antes de tomar qualquer decisão com base nestas páginas.',
    body: [['Natureza do conteúdo', '<p>O Webjornal organiza e descreve dados públicos. Nada aqui é recomendação, oferta, consultoria de valores mobiliários, análise de investimento ou aconselhamento jurídico, contábil ou tributário. O conteúdo não considera a sua situação pessoal.</p>'],
      ['Sem credenciamento', '<p>O Webjornal e a DeepSci Labs LLC não são analistas, consultores, corretores nem gestores credenciados pela CVM. O site não produz relatórios de análise.</p>'],
      ['Riscos', '<p>Ações podem perder valor, inclusive todo o capital investido. Resultados e operações passadas não garantem resultados futuros. A compra de um insider não significa que a ação vai subir, e uma venda não significa que vai cair.</p>'],
      ['Atrasos e erros', '<p>Os dados são publicados depois das operações e podem conter erros das próprias companhias. Confirme no documento oficial antes de decidir e, se precisar, procure um profissional credenciado.</p>'],
      ['Rankings', '<p>Uma posição em um ranking é o resultado de uma conta. Ela não indica qualidade, preço justo ou oportunidade.</p>']] },
  { id: 'termos-de-uso', group: 'legal', name: 'Termos de uso', photo: 'paulista', title: 'Termos de uso', lead: 'As condições para usar o Webjornal, em linguagem simples.',
    body: [['1. Quem oferece o site', `<p>${ADDRESS}. Ao usar o site, você concorda com estes termos.</p>`],
      ['2. Acesso', '<p>O acesso é gratuito e não exige cadastro. Podemos mudar, suspender ou encerrar páginas.</p>'],
      ['3. O que você pode fazer', '<p>Ler, compartilhar links, citar trechos com indicação da fonte e reutilizar a base de dados nas condições da <a href="/fontes-e-licencas">licença ODbL</a>.</p>'],
      ['4. O que não é permitido', list(['sobrecarregar o site ou tentar contornar as suas proteções', 'apresentar o conteúdo como recomendação de investimento ou como se fosse aprovado pela CVM, pela B3 ou pela SEC', 'usar os dados para perseguir, assediar ou expor pessoas citadas', 'usar o nome Webjornal para vender produtos financeiros'])],
      ['5. Informação, não aconselhamento', '<p>O <a href="/aviso-legal">aviso ao investidor</a> faz parte destes termos.</p>'],
      ['6. Exatidão', '<p>Trabalhamos com cuidado, mas não garantimos que os dados estejam completos, atualizados ou sem erros. O documento oficial prevalece.</p>'],
      ['7. Responsabilidade', '<p>Na medida permitida pela lei, não respondemos por perdas decorrentes de decisões tomadas com base no site ou de interrupções. Nada nestes termos exclui responsabilidades ou direitos que a lei aplicável não permite excluir, inclusive os do consumidor.</p>'],
      ['8. Links externos', '<p>Os links levam a documentos oficiais e outros sites sobre os quais não temos controle.</p>'],
      ['9. Mudanças', '<p>Uma alteração vale a partir da publicação nesta página, com nova data.</p>'],
      ['10. Dúvidas e conflitos', '<p>Escreva primeiro pelo <a href="/contato">formulário</a>: muitas questões se resolvem assim. Isso não limita o seu direito de procurar a Justiça ou as autoridades competentes.</p>']] },
  { id: 'privacidade', group: 'legal', name: 'Privacidade', photo: 'folhas', title: 'Política de privacidade', lead: 'Coletamos o mínimo, não vendemos nada e explicamos cada caso.',
    body: [['Quem é responsável', `<p>${ADDRESS} é a controladora dos dados. Este documento segue a ${LGPD}. O canal para assuntos de dados pessoais é o ${form('privacidade', 'formulário, assunto Privacidade')}.</p>`],
      ['Se você só visita o site', '<p>Não usamos cookies, contas, medição de audiência nem publicidade. A Cloudflare, que entrega as páginas, trata dados técnicos como endereço IP, navegador e página pedida, para fazer o site funcionar e protegê-lo. A base legal é o legítimo interesse em manter o serviço seguro.</p>'],
      ['Se você escreve para nós', `<p>Guardamos o assunto, o nome, o e-mail, a página indicada e a mensagem, somente para responder e cumprir obrigações legais. As mensagens são apagadas automaticamente depois de doze meses. Para limitar abusos, calculamos uma impressão cifrada do endereço IP, que muda a cada dia e é apagada em seguida. O endereço IP em si não é gravado com a mensagem.</p><p>Não envie dados sensíveis, documentos de identidade ou senhas.</p>`],
      ['Se você é citado em uma declaração', '<p>Publicamos o nome, a função e a operação de diretores e conselheiros que constam de formulários públicos obrigatórios. A base legal é o legítimo interesse de informar sobre dados tornados públicos por lei, respeitada a finalidade dessa publicidade: a transparência do mercado. Não publicamos endereço, CPF, contato nem dados da família.</p>'],
      ['Com quem compartilhamos', '<p>Com a Cloudflare, que hospeda o site e as mensagens, e com autoridades quando a lei exigir. Não vendemos nem alugamos dados.</p>'],
      ['Fora do Brasil', '<p>A editora fica nos Estados Unidos e a Cloudflare opera em vários países. Por isso, os dados podem ser tratados fora do Brasil.</p>'],
      ['Seus direitos', '<p>Você pode pedir acesso, correção, exclusão e outras medidas. Veja <a href="/seus-direitos">como exercer os seus direitos</a>.</p>'],
      ['Crianças e adolescentes', '<p>O site é voltado a adultos e não coleta conscientemente dados de menores de 18 anos.</p>'],
      ['Mudanças', '<p>Se passarmos a medir audiência ou exibir anúncios, atualizaremos esta página antes e pediremos o seu consentimento quando ele for necessário.</p>']] },
  { id: 'seus-direitos', group: 'legal', name: 'Seus direitos (LGPD)', photo: 'folhas', title: 'Seus direitos sobre dados pessoais (LGPD)', lead: 'O que você pode pedir, como pedir e em quanto tempo.',
    body: [['O que você pode pedir', `<p>O artigo 18 da ${LGPD} prevê, entre outros:</p>${list(['confirmação de que tratamos dados seus e acesso a eles', 'correção de dados incompletos, inexatos ou desatualizados', 'anonimização, bloqueio ou eliminação de dados desnecessários ou tratados em desacordo com a lei', 'informação sobre com quem os dados foram compartilhados', 'oposição ao tratamento, em caso de descumprimento da lei'])}`],
      ['Como pedir', `<p>Use o ${form('privacidade', 'formulário, assunto Privacidade')}, com o link da página ou o número de protocolo da mensagem. Podemos pedir uma informação adicional para confirmar que o pedido é seu, sem exigir documentos desnecessários. Não há custo.</p>`],
      ['Prazo', '<p>Para a confirmação de tratamento e o acesso, a lei prevê uma declaração completa em até 15 dias a partir do pedido. Tratamos os demais pedidos com o mesmo cuidado.</p>'],
      ['Nome em declaração oficial', '<p>Se o seu nome aparece por causa de um formulário entregue à SEC, avaliamos cada pedido considerando o interesse público, a sua função e o tempo decorrido. A retirada aqui não altera o documento original.</p>'],
      ['Não ficou satisfeito?', '<p>Você pode apresentar uma petição à <a href="https://www.gov.br/anpd/pt-br">Autoridade Nacional de Proteção de Dados (ANPD)</a>.</p>']] },
  { id: 'cookies', group: 'legal', name: 'Cookies', photo: 'folhas', title: 'Política de cookies: não usamos', lead: 'Por isso você não viu nenhum aviso pedindo para aceitar.',
    body: [['Nenhum cookie nosso', '<p>O Webjornal não grava cookies e não usa o armazenamento do navegador para identificar ou acompanhar você. Não há botões de redes sociais, pixels, mapas de calor nem anúncios.</p>'],
      ['Cookies técnicos de segurança', '<p>Em caso de ataque, a Cloudflare pode usar um cookie estritamente necessário para distinguir pessoas de robôs. Ele não serve para publicidade.</p>'],
      ['Cópias temporárias', '<p>O navegador guarda imagens e páginas por algum tempo para carregar mais rápido. Você pode apagá-las nas configurações dele.</p>'],
      ['Se isso mudar', '<p>Qualquer cookie que não seja necessário só será usado depois da sua escolha.</p>']] },
  { id: 'propriedade-intelectual', group: 'legal', name: 'Propriedade intelectual', photo: 'cidade', title: 'Propriedade intelectual', lead: 'O que é nosso, o que é público e como avisar um problema.',
    body: [['Textos, desenho e código', '<p>Pertencem à DeepSci Labs LLC, salvo indicação contrária. Você pode citar trechos com link para a página.</p>'],
      ['Dados', '<p>Os dados da CVM e a base derivada seguem a <a href="/fontes-e-licencas">licença ODbL</a>.</p>'],
      ['Marcas das companhias', '<p>Os nomes e códigos das empresas pertencem aos seus titulares e servem apenas para identificá-las. Não há parceria nem patrocínio.</p>'],
      ['Fotos e vídeos', '<p>São usados conforme a licença indicada nos <a href="/creditos">créditos</a>.</p>'],
      ['Avisar uma violação', `<p>Se um conteúdo usa uma obra sua sem autorização, envie pelo ${form('autoral', 'formulário, assunto Direitos autorais')} o link, a identificação da obra e a sua relação com ela.</p>`]] },
  { id: 'creditos', group: 'legal', name: 'Créditos de imagens', photo: 'casa', title: 'Créditos de fotos, vídeos e fontes', lead: 'As imagens criam o ambiente. Elas não retratam as pessoas ou empresas citadas.',
    body: [['Fotos e vídeos', '<p>Vêm do <a href="https://www.pexels.com/">Pexels</a>, sob a <a href="https://www.pexels.com/license/">licença Pexels</a>, que permite o uso comercial. As pessoas e os lugares mostrados não têm relação com as companhias, os insiders ou as operações.</p>'],
      ['Ícones e onda', '<p>Os ícones animados foram desenhados para o site. A onda lembra o calçadão de Copacabana.</p>'],
      ['Letras', '<p>As fontes tipográficas são distribuídas sob licença aberta e ficam hospedadas no próprio site.</p>']] },
];

const SUBJECTS = [['correcao', 'Correção de um dado'], ['resposta', 'Direito de resposta'], ['privacidade', 'Privacidade e dados pessoais'], ['autoral', 'Direitos autorais'], ['seguranca', 'Segurança do site'], ['acessibilidade', 'Acessibilidade'], ['imprensa', 'Imprensa'], ['parceria', 'Parcerias e publicidade'], ['outro', 'Outro assunto']];

export const legalPage = p => layout({ path: '/' + p.id, title: p.title, description: p.lead, hero: cover(esc(p.title), esc(p.lead), p.photo),
  body: section('', `<div class="texto-longo"><nav class="indice" aria-label="Nesta página"><p>Nesta página</p>${p.body.map(([h], i) => `<a href="#p${i + 1}">${esc(h)}</a>`).join('')}</nav><div class="leitura">${p.body.map(([h, t], i) => `<h2 id="p${i + 1}">${esc(h)}</h2>${t}`).join('')}<p class="nota">Versão de ${DATE}.</p></div></div>`)
    + section('Veja também', cards(LEGAL.filter(x => x.group === p.group && x !== p).map(x => ({ url: '/' + x.id, name: x.name, text: esc(x.lead) }))), { cls: 'areia' }) });

export const contactPage = () => layout({ path: '/contato', title: 'Contato: correções, imprensa, privacidade e parcerias', description: 'Fale com o Webjornal pelo formulário e receba um número de protocolo. Correções, direito de resposta, dados pessoais, imprensa e parcerias.',
  hero: cover('Como podemos ajudar?', 'Escreva pelo formulário e receba um número de protocolo na hora.', 'baia'),
  body: section('', `<div class="contato"><form class="formulario" method="post" action="/contato">
<p><label for="assunto">Assunto</label><select id="assunto" name="assunto" required><option value="">Escolha um assunto</option>${SUBJECTS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></p>
<div class="par"><p><label for="nome">Nome</label><input id="nome" name="nome" autocomplete="name" required minlength="2" maxlength="120"></p>
<p><label for="email">E-mail para a resposta</label><input id="email" name="email" type="email" autocomplete="email" required maxlength="200"></p></div>
<p><label for="pagina">Página do Webjornal <small>(opcional)</small></label><input id="pagina" name="pagina" maxlength="300" placeholder="www.webjornal.com/empresa/..."></p>
<p><label for="mensagem">Mensagem</label><textarea id="mensagem" name="mensagem" rows="8" required minlength="20" maxlength="5000" aria-describedby="dica"></textarea><small id="dica">Entre 20 e 5.000 caracteres. Não envie senhas, documentos ou dados bancários.</small></p>
<p class="oculto" aria-hidden="true"><label for="site">Não preencha</label><input id="site" name="site" tabindex="-1" autocomplete="off"></p>
<p class="aceite"><input id="aceite" name="aceite" type="checkbox" value="sim" required><label for="aceite">Li a <a href="/privacidade">política de privacidade</a> e entendo que estes dados serão usados para responder ao meu pedido.</label></p>
<button class="botao" type="submit">Enviar mensagem</button></form>
<div class="apoio"><h2>Antes de escrever</h2>${[['lupa', 'Um número parece errado', 'Compare com o documento oficial, que tem link em cada página.', '/correcoes', 'Como pedir uma correção'], ['documento', 'Fui citado em uma página', 'Você pode responder, corrigir ou exercer os seus direitos sobre dados.', '/direito-de-resposta', 'Direito de resposta'], ['equilibrio', 'Devo comprar esta ação?', 'Não damos recomendações de investimento, nem por mensagem.', '/aviso-legal', 'Aviso ao investidor']].map(([i, h, t, u, a]) => `<div>${icon(i)}<h3>${h}</h3><p>${t} <a href="${u}">${a}</a></p></div>`).join('')}
<p class="nota">${ADDRESS}.</p></div></div>`) });

export function siteMap({ sectors, years, guides, rankings }) {
  const col = (title, links) => `<div><h3>${title}</h3><ul>${links.map(([u, n]) => `<li><a href="${u}">${esc(n)}</a></li>`).join('')}</ul></div>`;
  return layout({ path: '/mapa-do-site', title: 'Mapa do site', description: 'Todas as seções do Webjornal em uma página: empresas, setores, anos, rankings, guias e informações legais.', hero: cover('Mapa do site', 'Tudo o que existe aqui, em uma página.', 'cidade'),
    body: section('', `<div class="alfabeto">${col('Explorar', [['/empresas', 'Empresas de A a Z'], ['/setores', 'Setores'], ['/meses', 'Mês a mês'], ['/pessoas', 'Declarações com nome'], ['/rankings', 'Rankings'], ['/fatos-relevantes', 'Fatos relevantes']])}${col('Rankings', rankings.map(r => ['/ranking/' + r.id, r.title]))}${col('Setores', sectors.map(s => ['/setor/' + s.id, s.name]))}${col('Anos', years.map(y => ['/ano/' + y, y]))}${col('Guias', [...guides.map(g => ['/guia/' + g.id, g.title]), ['/glossario', 'Glossário']])}${col('Institucional e legal', [...LEGAL.map(p => ['/' + p.id, p.name]), ['/contato', 'Contato']])}</div>`) });
}
