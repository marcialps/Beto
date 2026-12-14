/* Agrovel — aplicativo principal (extraído de index.html) */
// ============================================================
// DEFAULT DATA
// ============================================================
const DEFAULT_CATEGORIES = ['Racoes','Medicamentos','Equipamentos','Ferramentas','Sementes','Fertilizantes','Pet Shop','EPIs'];
function getCategories(){
  var c=DB.g('categories');
  if(Array.isArray(c)&&c.length) return c;
  var from=DB.products().filter(function(p){return p&&p.active&&p.category}).map(function(p){return p.category});
  var seen={},res=[];
  from.forEach(function(x){ if(!seen[x]){seen[x]=1;res.push(x);} });
  return res;
}

const NEWS_CATEGORIES = ['Notícias','Dicas','Eventos','Manejo','Tecnologia','Clínica','Promoções'];

const ALL_SPECIES = ['Caes','Gatos','Equinos','Bovinos','Aves','Suinos','Ovinos','Peixes'];

// ============================================================
// ROTAS REAIS / SEO
// O dominio publico definitivo e sempre agrovel.agr.br. O caminho
// (SITE_ROOT) e descoberto em tempo de execucao para o site funcionar
// tanto na raiz do dominio quanto no subdiretorio /Beto/ do GitHub Pages.
// ============================================================
var AGROVEL_ORIGIN = 'https://agrovel.agr.br';
var SITE_ROOT = (function(){
  try{
    var b=document.getElementById('agrovel-base')||document.querySelector('base[href]');
    return new URL((b&&b.getAttribute('href'))||'./',location.href).href;
  }catch(e){ return location.origin+'/'; }
})();
var SITE_ROOT_PATH = (function(){
  try{ return new URL(SITE_ROOT).pathname.replace(/\/?$/,'/'); }
  catch(e){ return '/'; }
})();

function slugify(s){
  return String(s==null?'':s)
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-zA-Z0-9]+/g,'-')
    .replace(/^-+|-+$/g,'')
    .toLowerCase()
    .slice(0,80)||'item';
}
function slugToTitle(s){
  return String(s==null?'':s).split('-').filter(Boolean).map(function(w){
    return w.charAt(0).toUpperCase()+w.slice(1);
  }).join(' ');
}
function absoluteImageUrl(src){
  var s=String(src==null?'':src);
  if(!s) return AGROVEL_ORIGIN+'/img/logo.webp';
  if(/^https?:\/\//i.test(s)) return s;
  if(s.indexOf('//')===0) return 'https:'+s;
  return AGROVEL_ORIGIN+'/'+s.replace(/^\.?\//,'');
}
// Capas antigas do blog foram gravadas como data URL no Firestore. O build
// extrai cada uma para img/blog/{id}.{ext}; para SEO/OG usamos o arquivo publico.
function newsCoverExt(cover){
  var m=/^data:image\/([a-zA-Z0-9.+-]+);base64,/i.exec(String(cover||''));
  var ext=m?m[1].toLowerCase():'jpeg';
  if(ext==='jpeg'||ext==='jpg') return 'jpg';
  if(ext==='svg+xml') return 'svg';
  if(ext==='png'||ext==='webp'||ext==='gif'||ext==='avif') return ext;
  return 'jpg';
}
function newsImageUrl(n){
  if(!n) return AGROVEL_ORIGIN+'/img/logo.webp';
  var c=String(n.cover||'');
  if(/^data:/i.test(c)) return AGROVEL_ORIGIN+'/img/blog/'+encodeURIComponent(n.id)+'.'+newsCoverExt(c);
  return absoluteImageUrl(c);
}

function appHref(route){
  return SITE_ROOT_PATH+String(route==null?'':route).replace(/^\/+/,'');
}
function absoluteUrl(route){
  return AGROVEL_ORIGIN+'/'+String(route==null?'':route).replace(/^\/+/,'');
}
// URL usada para COMPARTILHAR (WhatsApp, Instagram etc): segue o endereco
// em que o site esta aberto (GitHub Pages, dominio oficial, localhost, previa),
// para o link funcionar antes e depois da publicacao. Canonical/SEO continuam
// usando absoluteUrl(), fixo em AGROVEL_ORIGIN.
function sharePageUrl(route){
  var path=String(route==null?'':route).replace(/^\/+/,'');
  try{
    if(location.protocol==='http:'||location.protocol==='https:'){
      return new URL(path,SITE_ROOT).href;
    }
  }catch(e){}
  return absoluteUrl(path);
}
function categorySlug(cat){ return slugify(cat); }
function categoryHref(cat){ return appHref('categoria/'+categorySlug(cat)+'/'); }

function productPath(id){
  if(!id) return '';
  var p=null;
  try{ p=DB.products().find(function(x){return x&&x.id===id}); }catch(e){}
  var s=p?slugify(p.name):'';
  return 'produto/'+encodeURIComponent(id)+'/'+(s?s+'/':'');
}
function productHref(p){ return appHref(productPath(p&&p.id)); }

function newsPath(id){
  if(!id) return '';
  var n=null;
  try{ n=(DB.news()||[]).find(function(x){return x&&x.id===id}); }catch(e){}
  var s=n?slugify(n.title):'';
  return 'blog/'+encodeURIComponent(id)+'/'+(s?s+'/':'');
}
function newsHref(n){ return appHref(newsPath(n&&n.id)); }

function blogHref(){ return appHref('blog/'); }
function aboutHref(){ return appHref('sobre/'); }

function resolveCategorySlug(slug){
  if(!slug) return '';
  var cats=[];
  try{ cats=getAllCategories(); }catch(e){}
  for(var i=0;i<cats.length;i++){
    if(slugify(cats[i])===slug) return cats[i];
  }
  return '';
}

/*
const DEFAULT_PRODUCTS = [
  {id:'p1',name:'Racao Premium Caes Adultos 15kg',description:'Racao super premium para caes adultos. Proteina animal de alta qualidade, arroz integral, fibras prebioticas e omega 3 e 6 para pele e pelagem. Livre de corantes.',price:189.90,originalPrice:219.90,category:'Racoes',tags:['caes','adulto','premium','15kg'],brand:'Royal Canin',species:'Caes',unitType:'kg',unitQty:15,techInfo:'Proteina 26% | Omega 3: 0.3% | Omega 6: 2.5%',prescription:false,images:['https://picsum.photos/seed/racao-caes-15/600/500','https://picsum.photos/seed/racao-caes-15-2/600/500'],stock:42,sku:'RCA-001',rating:4.9,reviews:87,featured:true,active:true,createdAt:'2024-10-01'},
  {id:'p2',name:'Racao Gatos Castrados 7.5kg',description:'Racao para gatos castrados, baixo teor de gordura e alto teor de proteina. Auxilia controle de peso e saude urinaria. L-carnitina e taurina.',price:159.90,originalPrice:null,category:'Racoes',tags:['gatos','castrado','premium','7.5kg'],brand:'Royal Canin',species:'Gatos',unitType:'kg',unitQty:7.5,techInfo:'Proteina 32% | Gordura 12% | Taurina 0.1%',prescription:false,images:['https://picsum.photos/seed/racao-gatos/600/500','https://picsum.photos/seed/racao-gatos2/600/500'],stock:35,sku:'RGA-001',rating:4.8,reviews:62,featured:true,active:true,createdAt:'2024-10-05'},
  {id:'p3',name:'Racao Equinos Performance 20kg',description:'Racao balanceada para equinos de trabalho e esporte. Rica em fibras, vitaminas e minerais. Levedura viva para saude intestinal. Saco 20kg.',price:89.90,originalPrice:105.90,category:'Racoes',tags:['equinos','performance','20kg','energia'],brand:'Matsuda',species:'Equinos',unitType:'kg',unitQty:20,techInfo:'Proteina 14% | Fibra 16% | Calcio 0.9% | Fosforo 0.5%',prescription:false,images:['https://picsum.photos/seed/racao-equinos/600/500','https://picsum.photos/seed/racao-equinos2/600/500'],stock:28,sku:'REQ-001',rating:4.6,reviews:34,featured:false,active:true,createdAt:'2024-09-15'},
  {id:'p4',name:'Racao Aves Postura 25kg',description:'Racao completa para galinhas poedeiras. Calcio e fosforo balanceados para casca forte, graos selecionados e premix vitaminico. Saco 25kg.',price:79.90,originalPrice:null,category:'Racoes',tags:['aves','postura','25kg','poedeira'],brand:'Matsuda',species:'Aves',unitType:'kg',unitQty:25,techInfo:'Proteina 16% | Calcio 3.5% | Fosforo 0.6%',prescription:false,images:['https://picsum.photos/seed/racao-aves/600/500','https://picsum.photos/seed/racao-aves2/600/500'],stock:50,sku:'RAV-001',rating:4.5,reviews:29,featured:false,active:true,createdAt:'2024-08-20'},
  {id:'p5',name:'Racao Suinos Engorda 40kg',description:'Racao para suinos em fase de engorda e terminacao. Alta conversao alimentar com digestibilidade superior. Saco 40kg.',price:119.90,originalPrice:145.90,category:'Racoes',tags:['suinos','engorda','40kg'],brand:'Matsuda',species:'Suinos',unitType:'kg',unitQty:40,techInfo:'Proteina 18% | Gordura 4.5% | Lisina 1.0%',prescription:false,images:['https://picsum.photos/seed/racao-suinos/600/500','https://picsum.photos/seed/racao-suinos2/600/500'],stock:20,sku:'RSU-001',rating:4.4,reviews:18,featured:false,active:true,createdAt:'2024-07-10'},
  {id:'p6',name:'Antiparasitario Oral Caes 60mg',description:'Comprimido mastigavel sabor carne para controle de pulgas, carrapatos e vermes intestinais em caes. Age 30dias contra pulgas, 21dias contra carrapatos. 6 comprimidos.',price:145.90,originalPrice:175.90,category:'Medicamentos',tags:['antiparasitario','caes','pulga','carrapato','comprimido'],brand:'NexGard',species:'Caes',unitType:'un',unitQty:6,techInfo:'Afoxolaner 60mg | Caes 15-30kg | Uso oral',prescription:true,images:['https://picsum.photos/seed/antiparasitario-caes/600/500','https://picsum.photos/seed/antiparasitario-caes2/600/500'],stock:65,sku:'MED-001',rating:4.9,reviews:112,featured:true,active:true,createdAt:'2024-10-10'},
  {id:'p7',name:'Vermifugo Bovino Injetavel 100ml',description:'Vermifugo injetavel de amplo espectro para bovinos. Eficaz contra nematodeos gastrointestinais e pulmonares. Dose 1ml/50kg. Frasco 100ml.',price:89.90,originalPrice:null,category:'Medicamentos',tags:['vermifugo','bovino','injetavel','100ml'],brand:'Ivomec',species:'Bovinos',unitType:'ml',unitQty:100,techInfo:'Ivermectina 1% | Dose: 1ml/50kg | Carencia: 28d carne, 60d leite',prescription:true,images:['https://picsum.photos/seed/vermifugo-bovino/600/500','https://picsum.photos/seed/vermifugo-bovino2/600/500'],stock:38,sku:'MED-002',rating:4.7,reviews:45,featured:true,active:true,createdAt:'2024-09-25'},
  {id:'p8',name:'Vacina Polivalente Caes V8',description:'Vacina polivalente: Cinomose, Hepatite Infecciosa, Adenovirose, Parvovirose, Coronavirose e Leptospirose. Frasco 10 doses.',price:89.90,originalPrice:null,category:'Medicamentos',tags:['vacina','caes','v8','polivalente','imunizacao'],brand:'Zoetis',species:'Caes',unitType:'un',unitQty:10,techInfo:'V8 | Cepas atenuadas | Via subcutanea | Reforco anual | 2-8C',prescription:true,images:['https://picsum.photos/seed/vacina-caes/600/500','https://picsum.photos/seed/vacina-caes2/600/500'],stock:100,sku:'MED-003',rating:4.9,reviews:78,featured:true,active:true,createdAt:'2024-10-15'},
  {id:'p9',name:'Carrapaticida Bovino Pour-On 1L',description:'Carrapaticida pour-on de rapida absorcao contra carrapatos Rhipicephalus microplus. Dose 1ml/10kg. Frasco 1L.',price:129.90,originalPrice:159.90,category:'Medicamentos',tags:['carrapaticida','bovino','pour-on','1l'],brand:'Butox',species:'Bovinos',unitType:'l',unitQty:1,techInfo:'Deltametrina 2.5% | Dose: 1ml/10kg | Carencia: 14d carne, 3d leite',prescription:true,images:['https://picsum.photos/seed/carrapaticida/600/500','https://picsum.photos/seed/carrapaticida2/600/500'],stock:25,sku:'MED-004',rating:4.6,reviews:53,featured:false,active:true,createdAt:'2024-08-30'},
  {id:'p10',name:'Pulverizador Costal Manual 20L',description:'Pulverizador costal 20L. Bomba de alta pressao, alcas acolchoadas e bico regulavel (jato, neblina, leque). Ideal para defensivos e fertilizantes liquidos.',price:199.90,originalPrice:249.90,category:'Equipamentos',tags:['pulverizador','costal','20l','manual'],brand:'Guarany',species:null,unitType:'un',unitQty:1,techInfo:'20L | Pressao 4 bar | Bico regulavel | Peso: 4.5kg',prescription:false,images:['https://picsum.photos/seed/pulverizador/600/500','https://picsum.photos/seed/pulverizador2/600/500'],stock:15,sku:'EQU-001',rating:4.7,reviews:39,featured:true,active:true,createdAt:'2024-09-10'},
  {id:'p11',name:'Bebedouro Automatico para Aves 10L',description:'Bebedouro automatico com capacidade para 10 litros. Sistema de valvula que mantem a agua sempre fresca. Ideal para galinhas, patos e outras aves.',price:89.90,originalPrice:null,category:'Equipamentos',tags:['bebedouro','aves','automatico','10l'],brand:'Tramontina',species:'Aves',unitType:'un',unitQty:1,techInfo:'10L | Polipropileno | Valvula automatica | Facil limpeza',prescription:false,images:['https://picsum.photos/seed/bebedouro-aves/600/500','https://picsum.photos/seed/bebedouro-aves2/600/500'],stock:30,sku:'EQU-002',rating:4.5,reviews:22,featured:false,active:true,createdAt:'2024-08-15'},
  {id:'p12',name:'Cerca Eletrica Fio 500m',description:'Bobina com 500m de fio de aco galvanizado para cerca eletrica. Alta resistencia a tensao e corrosao. Ideal para delimitacao de pastagens.',price:149.90,originalPrice:179.90,category:'Equipamentos',tags:['cerca','eletrica','fio','500m','pastagem'],brand:'Belgo',species:null,unitType:'un',unitQty:1,techInfo:'Aco galvanizado | 500m | 2.5mm | Resistencia a tracao',prescription:false,images:['https://picsum.photos/seed/cerca-eletrica/600/500','https://picsum.photos/seed/cerca-eletrica2/600/500'],stock:18,sku:'EQU-003',rating:4.3,reviews:15,featured:false,active:true,createdAt:'2024-09-20'},
  {id:'p13',name:'Enxada Forjada C/ Cabo',description:'Enxada agricola forjada em aco carbono de alta resistencia. Cabo de eucalipto tratado. Largura da lamina: 12cm. Peso: 1.8kg.',price:69.90,originalPrice:null,category:'Ferramentas',tags:['enxada','forjada','cabo','madeira','agricola'],brand:'Tramontina',species:null,unitType:'un',unitQty:1,techInfo:'Aco carbono | Lamina 12cm | Cabo eucalipto | Peso 1.8kg',prescription:false,images:['https://picsum.photos/seed/enxada/600/500','https://picsum.photos/seed/enxada2/600/500'],stock:45,sku:'FER-001',rating:4.8,reviews:31,featured:true,active:true,createdAt:'2024-10-15'},
  {id:'p14',name:'Podador de Galhos Alta Alavanca',description:'Tesoura de poda com alta alavanca para cortes de ate 3cm de diametro. Lamina em aco temperada com tratamento anti-ferrugem. Cabo ergonomico.',price:129.90,originalPrice:159.90,category:'Ferramentas',tags:['podador','galhos','tesoura','poda'],brand:'Tramontina',species:null,unitType:'un',unitQty:1,techInfo:'Aco temperado | Corte ate 3cm | Cabo ergonomico | Anti-ferrugem',prescription:false,images:['https://picsum.photos/seed/podador/600/500','https://picsum.photos/seed/podador2/600/500'],stock:22,sku:'FER-002',rating:4.6,reviews:27,featured:false,active:true,createdAt:'2024-08-25'}

  ,{id:'p15',name:'Sementes Milho Hibrido 5kg',description:'Sementes de milho hibrido de alta produtividade para graos e silagem. Ciclo precoce, resistencia a doencas e alto potencial produtivo. Pacote 5kg.',price:189.90,originalPrice:null,category:'Sementes',tags:['milho','hibrido','5kg','graos','silagem'],brand:'Monsanto',species:null,unitType:'kg',unitQty:5,techInfo:'Ciclo precoce | Resistente a doencas | Alto vigor | PG: 98%',prescription:false,images:['https://picsum.photos/seed/milho/600/500','https://picsum.photos/seed/milho2/600/500'],stock:60,sku:'SEM-001',rating:4.7,reviews:43,featured:true,active:true,createdAt:'2024-09-05'},
  {id:'p16',name:'Sementes Pastagem Brachiaria 10kg',description:'Sementes de Brachiaria brizantha cv. Marandu para formacao de pastagens. Alta cobertura do solo, resistencia a seca e boa aceitacao pelos animais. Pacote 10kg.',price:159.90,originalPrice:195.90,category:'Sementes',tags:['pastagem','brachiaria','10kg','capim'],brand:'Sementes Oeste',species:null,unitType:'kg',unitQty:10,techInfo:'Brachiaria brizantha | VC: 70% | Pureza: 98% | Sementes revestidas',prescription:false,images:['https://picsum.photos/seed/brachiaria/600/500','https://picsum.photos/seed/brachiaria2/600/500'],stock:33,sku:'SEM-002',rating:4.5,reviews:38,featured:false,active:true,createdAt:'2024-09-12'},
  {id:'p17',name:'Fertilizante NPK 10-10-10 25kg',description:'Fertilizante mineral misto NPK 10-10-10 para aplicacao em diversas culturas. Formula balanceada para crescimento vegetativo e desenvolvimento radicular. Saco 25kg.',price:89.90,originalPrice:109.90,category:'Fertilizantes',tags:['npk','fertilizante','10-10-10','25kg','adubo'],brand:'Yara',species:null,unitType:'kg',unitQty:25,techInfo:'N 10% | P2O5 10% | K2O 10% | Granulado | Aplicacao solo',prescription:false,images:['https://picsum.photos/seed/npk/600/500','https://picsum.photos/seed/npk2/600/500'],stock:70,sku:'FER-003',rating:4.6,reviews:55,featured:true,active:true,createdAt:'2024-10-08'},
  {id:'p18',name:'Suplemento Mineral Bovino 30kg',description:'Suplemento mineral para bovinos de corte e leite. Formula completa com macro e microminerais, vitaminas A, D e E. Garante desempenho e reproducao. Saco 30kg.',price:139.90,originalPrice:null,category:'Fertilizantes',tags:['suplemento','mineral','bovino','30kg','sale'],brand:'Matsuda',species:'Bovinos',unitType:'kg',unitQty:30,techInfo:'Ca 12% | P 6% | Mg 2% | Zn 0.5% | Vit A, D, E | Consumo 80g/dia',prescription:false,images:['https://picsum.photos/seed/suplemento-bovino/600/500','https://picsum.photos/seed/suplemento-bovino2/600/500'],stock:25,sku:'FER-004',rating:4.4,reviews:19,featured:false,active:true,createdAt:'2024-07-22'},
  {id:'p19',name:'Cobertura para Caes Grande',description:'Cobertura macia e resistente para caes de porte grande. Revestimento em poliester impermeavel, enchimento em fibra siliconada. Lavavel a maquina. 80x60cm.',price:89.90,originalPrice:119.90,category:'Pet Shop',tags:['cobertura','caes','grande','cama','pet'],brand:'DogLife',species:'Caes',unitType:'un',unitQty:1,techInfo:'Poliester impermeavel | Fibra siliconada | 80x60cm | Lavavel',prescription:false,images:['https://picsum.photos/seed/cobertura-caes/600/500','https://picsum.photos/seed/cobertura-caes2/600/500'],stock:20,sku:'PET-001',rating:4.7,reviews:48,featured:true,active:true,createdAt:'2024-10-20'},
  {id:'p20',name:'Brinquedo para Caes Kong Medio',description:'Brinquedo classico Kong para caes de porte medio. Feito em borracha natural resistente. Perfeito para recreacao, ansiedade e estimulo mental. Pode ser recheado com petiscos.',price:79.90,originalPrice:null,category:'Pet Shop',tags:['brinquedo','caes','kong','borracha','medio'],brand:'Kong',species:'Caes',unitType:'un',unitQty:1,techInfo:'Borracha natural | Porte medio | Resistente | BPA free',prescription:false,images:['https://picsum.photos/seed/kong-caes/600/500','https://picsum.photos/seed/kong-caes2/600/500'],stock:55,sku:'PET-002',rating:4.9,reviews:93,featured:true,active:true,createdAt:'2024-10-25'},
  {id:'p21',name:'Shampoo Antipulgas Pet 500ml',description:'Shampoo com formula antipulgas e carrapatos para caes e gatos. Limpa profundamente enquanto elimina parasitas. pH neutro e perfume suave. Frasco 500ml.',price:39.90,originalPrice:49.90,category:'Pet Shop',tags:['shampoo','antipulgas','pet','higiene','500ml'],brand:'PetClean',species:null,unitType:'ml',unitQty:500,techInfo:'pH neutro | Principio ativo permetrina 0.2% | Uso topico',prescription:false,images:['https://picsum.photos/seed/shampoo-pet/600/500','https://picsum.photos/seed/shampoo-pet2/600/500'],stock:40,sku:'PET-003',rating:4.5,reviews:67,featured:false,active:true,createdAt:'2024-09-28'},
  {id:'p22',name:'Luva de Raspa Couro Rural',description:'Luva de raspa em couro legítimo para protecao em trabalhos rurais. Reforcada na palma e dedos, punho elastico. Ideal para lida com cerca, ferramentas e animais.',price:35.90,originalPrice:null,category:'EPIs',tags:['luva','raspa','couro','rural','protecao'],brand:'Tramontina',species:null,unitType:'par',unitQty:1,techInfo:'Couro raspa legitimo | Reforcada | Punho elastico | Tamanho unico',prescription:false,images:['https://picsum.photos/seed/luva-raspa/600/500','https://picsum.photos/seed/luva-raspa2/600/500'],stock:80,sku:'EPI-001',rating:4.6,reviews:41,featured:true,active:true,createdAt:'2024-10-05'},
  {id:'p23',name:'Bota de Borracha Rural Preta',description:'Bota de borracha para trabalhos rurais e pesados. Solado antiderrapante, forro interno em algodao e palmilha removivel. Cano medio (38cm). Resistente a lama e produtos quimicos.',price:89.90,originalPrice:109.90,category:'EPIs',tags:['bota','borracha','rural','preta','impermeavel'],brand:'Bracol',species:null,unitType:'par',unitQty:1,techInfo:'Borracha natural | Cano 38cm | Solado antiderrapante | Tam 35-44',prescription:false,images:['https://picsum.photos/seed/bota-rural/600/500','https://picsum.photos/seed/bota-rural2/600/500'],stock:36,sku:'EPI-002',rating:4.7,reviews:59,featured:false,active:true,createdAt:'2024-08-18'},
  {id:'p24',name:'Aspersor para Irrigacao Setorial',description:'Aspersor setorial de impacto para irrigacao de pastagens e culturas. Alcance de 12 a 18 metros de raio. Angulo ajustavel de 20 a 360 graus. Conexao para mangueira 3/4.',price:45.90,originalPrice:null,category:'Equipamentos',tags:['aspersor','irrigacao','setorial','impacto'],brand:'Faber',species:null,unitType:'un',unitQty:1,techInfo:'Raio 12-18m | Angulo 20-360 | Conexao 3/4 | Vazao 1.500 L/h',prescription:false,images:['https://picsum.photos/seed/aspersor/600/500','https://picsum.photos/seed/aspersor2/600/500'],stock:44,sku:'EQU-004',rating:4.4,reviews:23,featured:false,active:true,createdAt:'2024-09-18'}
];
*/


const DEFAULT_NEWS = [
  {id:'n1',title:'Calendário sanitário e manejo de rebanho: o que o produtor deve observar em 2026',category:'Manejo',
    excerpt:'Vacinações, vermifugações e atualização cadastral: organize as datas e mantenha a sanidade do seu rebanho em dia durante todo o ano.',
    content:[
      '# Por que planejar a sanidade do rebanho?',
      'Manter um calendário sanitário organizado é a base de uma pecuária produtiva e lucrativa. A prevenção evita perdas, reduz custos e valoriza o plantel.',
      '## Etapas importantes para o ano',
      '- Vacinação contra febre aftosa nas janelas previstas pelo estado;',
      '- Vermifugação estratégica nos meses de maio, agosto e novembro;',
      '- Atualização cadastral do rebanho junto ao órgão de defesa sanitária;',
      '- Controle de carrapatos com rotação de princípios ativos.',
      'Conte sempre com o suporte técnico da Agrovel para escolher os melhores produtos e organizar o manejo da sua propriedade.'
    ].join('\n'),
    tags:['sanidade','bovinos','calendário','vacinação'],cover:'https://picsum.photos/seed/agrovel-bovinos/1200/630',video:null,author:'Equipe Agrovel',featured:true,active:true,views:214,createdAt:'2026-08-20T10:00:00'},
  {id:'n2',title:'Carrapato bovino: como fazer um controle eficaz na sua propriedade',category:'Dicas',
    excerpt:'O carrapato é um dos maiores vilões da pecuária. Veja estratégias práticas de controle e rotação de produtos para proteger o rebanho.',
    content:[
      '# O carrapato no dia a dia da fazenda',
      'O Rhipicephalus microplus causa prejuízos diretos e indiretos: quedas na produção, transmissão de doenças e desvalorização do couro.',
      '## Estratégias de controle',
      '- Aplicação de carrapaticidas com rotação de princípios ativos;',
      '- Tratamento estratégico nas épocas de maior infestação;',
      '- Rotação de piquetes para quebrar o ciclo do parasita;',
      '- Acompanhamento veterinário para escolha do produto ideal.',
      'Na Agrovel você encontra linhas pour-on, injetáveis e de banho para cada realidade de criação.'
    ].join('\n'),
    tags:['bovinos','carrapato','sanidade','carrapaticida'],cover:'https://picsum.photos/seed/agrovel-carrapato/1200/630',video:null,author:'Equipe Agrovel',featured:false,active:true,views:187,createdAt:'2026-08-12T09:30:00'},
  {id:'n3',title:'Agrovel marca presença em evento regional do agronegócio',category:'Eventos',
    excerpt:'A Agrovel participou da edição deste ano com demonstrações de produtos e atendimento técnico aos produtores da região.',
    content:[
      '# A Agrovel no evento',
      'Mais uma vez marcamos presença em um dos maiores encontros regionais voltados ao produtor rural.',
      '## O que rolou por lá',
      '- Demonstração de medicamentos, nutrição e equipamentos;',
      '- Atendimento técnico individualizado para cada cultura e rebanho;',
      '- Novidades em tecnologia para o manejo no campo.',
      'Agradecemos a todos que visitaram nosso estande. Até a próxima edição!'
    ].join('\n'),
    tags:['eventos','agrovel','agronegócio'],cover:'https://picsum.photos/seed/agrovel-evento/1200/630',video:null,author:'Equipe Agrovel',featured:false,active:true,views:96,createdAt:'2026-08-05T14:00:00'},
  {id:'n4',title:'Nutrição de equinos: como escolher a ração ideal',category:'Dicas',
    excerpt:'Cada fase da vida exige uma nutrição diferente. Saiba como avaliar a melhor ração para o seu cavalo de trabalho, esporte ou lazer.',
    content:[
      '# Nutrição que faz diferença',
      'A alimentação correta reflete diretamente no desempenho, na saúde e no bem-estar dos equinos.',
      '## O que observar na hora da escolha',
      '- Idade, peso e nível de atividade do animal;',
      '- Níveis de proteína e fibra declarados na embalagem;',
      '- Qualidade e procedência dos ingredientes;',
      '- Recomendação do médico veterinário.',
      'Em dúvida? A equipe Agrovel ajuda você a escolher a ração certa para cada etapa.'
    ].join('\n'),
    tags:['equinos','nutrição','ração'],cover:'https://picsum.photos/seed/agrovel-equinos/1200/630',video:null,author:'Equipe Agrovel',featured:false,active:true,views:142,createdAt:'2026-07-28T11:00:00'},
  {id:'n5',title:'Equipamentos que facilitam o dia a dia no campo',category:'Tecnologia',
    excerpt:'Pulverizadores, bebedouros e cercas: conheça os equipamentos que aumentam a eficiência da rotina rural com durabilidade e economia.',
    content:[
      '# Tecnologia a favor do produtor',
      'Investir em bons equipamentos reduz o esforço manual, economiza insumos e aumenta a produtividade.',
      '## Itens que fazem a diferença',
      '- Pulverizadores com bicos reguláveis e alta durabilidade;',
      '- Bebedouros automáticos que mantêm a água sempre limpa;',
      '- Eletrificadores e fios de alta resistência para o manejo.',
      'Fale com a Agrovel e confira as melhores marcas do mercado.'
    ].join('\n'),
    tags:['equipamentos','tecnologia','campo'],cover:'https://picsum.photos/seed/agrovel-equipamentos/1200/630',video:null,author:'Equipe Agrovel',featured:false,active:true,views:88,createdAt:'2026-07-20T08:30:00'},
  {id:'n6',title:'Preparando a propriedade para a primavera: manejo de pastagens',category:'Manejo',
    excerpt:'Com a chegada da estação, chega também o momento de cuidar das pastagens. Veja dicas de adubação, rotação e recuperação de áreas.',
    content:[
      '# Pastagens prontas para a estação',
      'A primavera é o período-chave para garantir volume e qualidade de forragem no ano todo.',
      '## Dicas de manejo',
      '- Faça a análise de solo e corrija a adubação;',
      '- Diferir pastos para permitir descanso e rebrota;',
      '- Controle plantas daninhas antes da seca;',
      '- Monitore a lotação dos piquetes.',
      'Uma pastagem bem manejada reduz custos e melhora o desempenho dos animais.'
    ].join('\n'),
    tags:['pastagem','manejo','primavera'],cover:'https://picsum.photos/seed/agrovel-pastagem/1200/630',video:null,author:'Equipe Agrovel',featured:false,active:true,views:73,createdAt:'2026-07-15T10:00:00'}
];

// Configuracao de acesso (GOOGLE_ALLOWED_EMAILS) carregada de admin-config.js

/*
const DEFAULT_CUSTOMERS = [
  {id:'c1',name:'Joao Fazendeiro',email:'joao@email.com',phone:'(11) 99123-4567',city:'Sao Paulo',state:'SP',orders:['o1','o3','o8'],totalSpent:524.60,createdAt:'2024-08-10'},
  {id:'c2',name:'Maria Produtora',email:'maria@email.com',phone:'(21) 98765-4321',city:'Rio de Janeiro',state:'RJ',orders:['o2','o6'],totalSpent:489.80,createdAt:'2024-09-02'},
  {id:'c3',name:'Carlos Criador',email:'carlos@email.com',phone:'(31) 97654-3210',city:'Belo Horizonte',state:'MG',orders:['o4','o9'],totalSpent:676.70,createdAt:'2024-09-18'},
  {id:'c4',name:'Ana Rural',email:'ana@email.com',phone:'(41) 96543-2109',city:'Curitiba',state:'PR',orders:['o5'],totalSpent:359.80,createdAt:'2024-10-05'},
  {id:'c5',name:'Pedro Agrario',email:'pedro@email.com',phone:'(51) 95432-1098',city:'Porto Alegre',state:'RS',orders:['o7','o10','o11'],totalSpent:893.40,createdAt:'2024-10-20'},
  {id:'c6',name:'Lucia Pecuarista',email:'lucia@email.com',phone:'(85) 94321-0987',city:'Fortaleza',state:'CE',orders:['o12'],totalSpent:445.70,createdAt:'2024-11-01'},
  {id:'c7',name:'Roberto Sitio',email:'roberto@email.com',phone:'(71) 93210-9876',city:'Salvador',state:'BA',orders:['o13','o14'],totalSpent:619.80,createdAt:'2024-11-12'},
  {id:'c8',name:'Fernanda Campo',email:'fernanda@email.com',phone:'(62) 92109-8765',city:'Goiania',state:'GO',orders:['o15'],totalSpent:189.90,createdAt:'2024-11-20'}
];

const DEFAULT_ORDERS = [
  {id:'o1',customerId:'c1',customerName:'Joao Fazendeiro',items:[{productId:'p1',name:'Racao Caes 15kg',qty:1,price:189.90},{productId:'p6',name:'Antiparasitario Caes',qty:1,price:145.90}],subtotal:335.80,shipping:15,total:350.80,status:'entregue',payment:'cartao',createdAt:'2024-08-15'},
  {id:'o2',customerId:'c2',customerName:'Maria Produtora',items:[{productId:'p13',name:'Enxada Forjada',qty:2,price:69.90},{productId:'p22',name:'Luva Raspa',qty:3,price:35.90}],subtotal:247.50,shipping:0,total:247.50,status:'entregue',payment:'pix',createdAt:'2024-09-05'},
  {id:'o3',customerId:'c1',customerName:'Joao Fazendeiro',items:[{productId:'p4',name:'Racao Aves 25kg',qty:2,price:79.90}],subtotal:159.80,shipping:12,total:171.80,status:'entregue',payment:'boleto',createdAt:'2024-09-15'},
  {id:'o4',customerId:'c3',customerName:'Carlos Criador',items:[{productId:'p7',name:'Vermifugo Bovino',qty:3,price:89.90},{productId:'p9',name:'Carrapaticida 1L',qty:1,price:129.90}],subtotal:399.60,shipping:20,total:419.60,status:'entregue',payment:'cartao',createdAt:'2024-09-22'},
  {id:'o5',customerId:'c4',customerName:'Ana Rural',items:[{productId:'p17',name:'NPK 10-10-10 25kg',qty:2,price:89.90},{productId:'p15',name:'Sementes Milho 5kg',qty:1,price:189.90}],subtotal:369.70,shipping:0,total:369.70,status:'entregue',payment:'pix',createdAt:'2024-10-08'},
  {id:'o6',customerId:'c2',customerName:'Maria Produtora',items:[{productId:'p10',name:'Pulverizador 20L',qty:1,price:199.90},{productId:'p24',name:'Aspersor Irrigacao',qty:2,price:45.90}],subtotal:291.70,shipping:0,total:291.70,status:'entregue',payment:'cartao',createdAt:'2024-10-18'},
  {id:'o7',customerId:'c5',customerName:'Pedro Agrario',items:[{productId:'p3',name:'Racao Equinos 20kg',qty:2,price:89.90},{productId:'p16',name:'Sementes Brachiaria',qty:2,price:159.90}],subtotal:499.60,shipping:0,total:499.60,status:'entregue',payment:'pix',createdAt:'2024-10-25'},
  {id:'o8',customerId:'c1',customerName:'Joao Fazendeiro',items:[{productId:'p20',name:'Kong Caes',qty:1,price:79.90},{productId:'p19',name:'Cobertura Caes',qty:1,price:89.90}],subtotal:169.80,shipping:0,total:169.80,status:'enviado',payment:'cartao',createdAt:'2024-11-02'},
  {id:'o9',customerId:'c3',customerName:'Carlos Criador',items:[{productId:'p18',name:'Suplemento Mineral 30kg',qty:2,price:139.90},{productId:'p5',name:'Racao Suinos 40kg',qty:1,price:119.90}],subtotal:399.70,shipping:12,total:411.70,status:'enviado',payment:'pix',createdAt:'2024-11-08'},
  {id:'o10',customerId:'c5',customerName:'Pedro Agrario',items:[{productId:'p1',name:'Racao Caes 15kg',qty:2,price:189.90}],subtotal:379.80,shipping:0,total:379.80,status:'processando',payment:'boleto',createdAt:'2024-11-15'},
  {id:'o11',customerId:'c5',customerName:'Pedro Agrario',items:[{productId:'p6',name:'Antiparasitario Caes',qty:2,price:145.90}],subtotal:291.80,shipping:0,total:291.80,status:'processando',payment:'cartao',createdAt:'2024-11-20'},
  {id:'o12',customerId:'c6',customerName:'Lucia Pecuarista',items:[{productId:'p8',name:'Vacina V8',qty:3,price:89.90},{productId:'p21',name:'Shampoo Pet 500ml',qty:2,price:39.90}],subtotal:349.50,shipping:0,total:349.50,status:'pendente',payment:'pix',createdAt:'2024-11-25'},
  {id:'o13',customerId:'c7',customerName:'Roberto Sitio',items:[{productId:'p11',name:'Bebedouro Aves 10L',qty:1,price:89.90},{productId:'p14',name:'Podador Galhos',qty:1,price:129.90},{productId:'p23',name:'Bota Rural',qty:1,price:89.90}],subtotal:309.70,shipping:15,total:324.70,status:'entregue',payment:'cartao',createdAt:'2024-11-10'},
  {id:'o14',customerId:'c7',customerName:'Roberto Sitio',items:[{productId:'p12',name:'Fio Cerca 500m',qty:1,price:149.90},{productId:'p22',name:'Luva Raspa',qty:2,price:35.90}],subtotal:221.70,shipping:0,total:221.70,status:'enviado',payment:'pix',createdAt:'2024-11-22'},
  {id:'o15',customerId:'c8',customerName:'Fernanda Campo',items:[{productId:'p17',name:'NPK 10-10-10 25kg',qty:2,price:89.90}],subtotal:179.80,shipping:0,total:179.80,status:'pendente',payment:'boleto',createdAt:'2024-11-28'}
];
*/

// ============================================================
// ORDEM ALFABETICA DO CATALOGO
// Comparador usado tanto na tela quanto para conferir a ordem de chegada
// dos produtos. Ele replica a ordenacao do Firestore (ordem de codigo de
// caractere, com desempate pelo id do documento), para que a lista exibida
// seja exatamente a ordem em que os lotes sao buscados. Assim um lote novo
// so entra no FIM da grade e os cards ja na tela nunca trocam de lugar.
// ============================================================
function compareByName(a,b){
  var an=(a&&a.name!=null)?String(a.name):'';
  var bn=(b&&b.name!=null)?String(b.name):'';
  if(an!==bn) return an<bn?-1:1;
  var ai=(a&&a.id!=null)?String(a.id):'';
  var bi=(b&&b.id!=null)?String(b.id):'';
  if(ai===bi) return 0;
  return ai<bi?-1:1;
}

// ============================================================
// DB - Google Firebase (Firestore)
// Dados de informacoes e referencias persistidos no Firestore.
// Os uploads de midia/imagens continuam sendo salvos nas pastas
// locais (img/produtos, img/promocoes) conforme ja configurado.
// ============================================================
const DB = (function(){
  const mem = {};                       // cache em memoria (espelho)
  const fire = { db: null };            // instancia do Firestore
  const COLL = ['products','orders','customers','users','categories','promos','events','cart','news','highlights','testimonials'];
  const pending = {};
  const timers = {};

  const eventsCol = function(){ return fire.db? fire.db.collection('agrovel_data').doc('events').collection('items') : null; };
  const _eventsBaseline = {};

  const LOCAL_CACHE_KEY='agrovel_cat_cache';
  const LOCAL_CACHE_VER=3;
  // Ressincronizacao completa periodica de seguranca (7 dias): cobre alteracoes
  // feitas FORA do painel admin (ex.: console do Firebase), que nao passam pela
  // revisao. Entre uma e outra, o catalogo e atualizado so por delta.
  const FULL_RESYNC_MAX_MS=7*24*60*60*1000;
  const CRITICAL_KEYS=['categories','users','cart','promos','highlights','testimonials','views_reset_at'];

  // --- Cache do catalogo no IndexedDB ---
  // O catalogo completo (milhares de produtos) passou a ficar no IndexedDB:
  // o localStorage tem limite pratico de ~5MB por origem e o catalogo grande
  // estourava esse teto silenciosamente (saveCache() desistia de salvar).
  // O IndexedDB guarda a lista inteira junto do "marco" de sincronizacao
  // (revisao + watermark), sem limite pequeno.
  const _idb=(function(){
    const NAME='agrovel_catalog', STORE='kv';
    let _p=null;
    function open(){
      if(_p) return _p;
      _p=new Promise(function(resolve,reject){
        try{
          if(!window.indexedDB){ reject(new Error('IndexedDB indisponivel')); return; }
          const req=indexedDB.open(NAME,1);
          req.onupgradeneeded=function(){ try{ req.result.createObjectStore(STORE); }catch(e){} };
          req.onsuccess=function(){ resolve(req.result); };
          req.onerror=function(){ reject(req.error||new Error('IndexedDB error')); };
        }catch(e){ reject(e); }
      });
      return _p;
    }
    function get(key){
      return open().then(function(db){
        return new Promise(function(resolve,reject){
          try{
            const rq=db.transaction(STORE,'readonly').objectStore(STORE).get(key);
            rq.onsuccess=function(){ resolve(rq.result); };
            rq.onerror=function(){ reject(rq.error); };
          }catch(e){ reject(e); }
        });
      });
    }
    function put(key,val){
      return open().then(function(db){
        return new Promise(function(resolve,reject){
          try{
            const tx=db.transaction(STORE,'readwrite');
            tx.objectStore(STORE).put(val,key);
            tx.oncomplete=function(){ resolve(); };
            tx.onerror=function(){ reject(tx.error); };
            tx.onabort=function(){ reject(tx.error); };
          }catch(e){ reject(e); }
        });
      });
    }
    function del(key){
      return open().then(function(db){
        return new Promise(function(resolve,reject){
          try{
            const tx=db.transaction(STORE,'readwrite');
            tx.objectStore(STORE).delete(key);
            tx.oncomplete=function(){ resolve(); };
            tx.onerror=function(){ reject(tx.error); };
            tx.onabort=function(){ reject(tx.error); };
          }catch(e){ reject(e); }
        });
      });
    }
    return {get:get,put:put,del:del};
  })();

  // Converte Timestamp do Firestore / {seconds,nanoseconds} / Date / number em ms.
  function _tsMs(ts){
    try{
      if(!ts) return 0;
      if(typeof ts==='number') return isFinite(ts)?ts:0;
      if(typeof ts.toMillis==='function') return ts.toMillis();
      if(typeof ts.seconds==='number') return ts.seconds*1000;
      var d=new Date(ts).getTime();
      return isFinite(d)?d:0;
    }catch(e){ return 0; }
  }

  // Marco da ultima sincronizacao bem-sucedida: {rev, wm, ts}.
  // rev = revisao do catalogo no products_meta; wm = maior updatedAt visto
  // (relogio do servidor); ts = quando sincronizamos (para o resync periodico).
  let _cacheSync=null;
  let _idbSaveTimer=null;
  // Gravacao no IndexedDB: nao pode reescrever os mesmos blocos a cada pagina
  // da varredura. O intervalo minimo deixa a gravacao para o fim do lote.
  const IDB_SAVE_MIN_MS=5000;
  let _idbLastSaveTs=0;
  // Throttle do localStorage: saveCache() e chamado dezenas de vezes durante o
  // boot (promocoes, categorias, destaques, cada lote de produtos...).
  let _cacheSaveTimer=null;
  let _cacheSavePending=false;

  // --- Catalogo no IndexedDB em blocos (chunks) ---
  // O catalogo e salvo em blocos de IDB_CHUNK_SIZE produtos:
  // - a leitura inicial carrega o primeiro bloco e ja libera a primeira tela;
  // - a gravacao marca apenas os blocos que mudaram (append, edicao de um
  //   produto etc.), em vez de reescrever o catalogo inteiro (varios MB) a
  //   cada saveCache() - inclusive quando o usuario so abriu um produto.
  const IDB_CHUNK_SIZE=1000;
  const IDB_META_KEY='catalog_meta';
  const IDB_LEGACY_KEY='catalog';
  let _idbChunkCount=0;               // quantidade de blocos atualmente salvos
  let _idbDirtyChunks=null;           // Set de indices de blocos alterados (-1 = todos)
  let _idbSaving=false;
  let _idbLegacyPending=false;        // cache no formato antigo aguardando migracao

  function _idbMarkDirty(from,to){
    if(!fire.db && !mem['products']) return;
    if(!_idbDirtyChunks) _idbDirtyChunks=new Set();
    if(from===undefined||from<0){ _idbDirtyChunks.add(-1); return; }
    if(_idbDirtyChunks.has(-1)) return;
    if(to===undefined) to=from+1;
    for(var i=from;i<to;i++) _idbDirtyChunks.add(Math.floor(i/IDB_CHUNK_SIZE));
  }

  // Marcador central de mudanca do catalogo: marca os blocos do IndexedDB
  // afetados e invalida os caches derivados da tela (filtro/ordenacao).
  function _markProductsChanged(fromIdx,toIdx){
    _bumpProductsVersion();
    _idbMarkDirty(fromIdx===undefined?-1:fromIdx, toIdx);
  }

  function _writeLocalCache(){
    try{
      var data={v:LOCAL_CACHE_VER,ts:Date.now()};
      CRITICAL_KEYS.forEach(function(k){ data[k]=mem[k]; });
      if(mem['products_meta']&&typeof mem['products_meta'].total==='number') data['products_meta']=mem['products_meta'];
      localStorage.setItem(LOCAL_CACHE_KEY,JSON.stringify(data));
    }catch(e){}
    _scheduleIdbSave();
  }
  // No maximo 1 gravacao por segundo, com uma gravacao final para nao perder o
  // estado mais recente (o localStorage inteiro e reescrito a cada chamada).
  function saveCache(){
    if(_cacheSaveTimer){ _cacheSavePending=true; return; }
    _writeLocalCache();
    _cacheSaveTimer=setTimeout(function(){
      _cacheSaveTimer=null;
      if(_cacheSavePending){ _cacheSavePending=false; _writeLocalCache(); }
    },1000);
  }
  function _scheduleIdbSave(delay){
    if(!_idbDirtyChunks||!_idbDirtyChunks.size) return;
    if(_idbSaveTimer) return;
    var wait=delay;
    if(wait===undefined){
      wait=IDB_SAVE_MIN_MS-(Date.now()-_idbLastSaveTs);
      if(wait<400) wait=400;
    }
    _idbSaveTimer=setTimeout(function(){ _idbSaveTimer=null; _saveIdbCatalog(); },wait);
  }
  async function _saveIdbCatalog(force){
    if(_idbSaveTimer){ clearTimeout(_idbSaveTimer); _idbSaveTimer=null; }
    if(_idbSaving) return; // a rodada em andamento re-agenda ao terminar
    if(!_idbDirtyChunks||!_idbDirtyChunks.size) return;
    if(!force&&_idbLastSaveTs&&Date.now()-_idbLastSaveTs<IDB_SAVE_MIN_MS){
      _scheduleIdbSave();
      return;
    }
    const list=Array.isArray(mem['products'])?mem['products']:[];
    const chunks=Math.ceil(list.length/IDB_CHUNK_SIZE);
    const dirty=_idbDirtyChunks; _idbDirtyChunks=null;
    const all=dirty.has(-1);
    _idbSaving=true;
    try{
      for(var c=0;c<chunks;c++){
        if(!all&&!dirty.has(c)) continue;
        await _idb.put('catalog_c'+c, list.slice(c*IDB_CHUNK_SIZE,(c+1)*IDB_CHUNK_SIZE));
      }
      // Meta por ultimo: so aponta para blocos ja gravados.
      await _idb.put(IDB_META_KEY,{sync:_cacheSync||null,ts:Date.now(),count:list.length,chunks:chunks,cursor:_catalogCursor||null});
      for(var d=chunks;d<_idbChunkCount;d++){ try{ await _idb.del('catalog_c'+d); }catch(e){} }
      _idbChunkCount=chunks;
      if(_idbLegacyPending){
        _idbLegacyPending=false;
        try{ await _idb.del(IDB_LEGACY_KEY); }catch(e){}
      }
    }catch(e){
      // Falhou: marca tudo de novo para a proxima tentativa nao perder nada.
      _idbMarkDirty(-1);
    }finally{
      _idbSaving=false;
      _idbLastSaveTs=Date.now();
      if(_idbDirtyChunks&&_idbDirtyChunks.size) _scheduleIdbSave();
    }
  }
  async function loadCache(onPartial){
    var has=false;
    try{
      var raw=localStorage.getItem(LOCAL_CACHE_KEY);
      if(raw){
        var c=JSON.parse(raw);
        if(c&&c.v===LOCAL_CACHE_VER){
          CRITICAL_KEYS.forEach(function(k){ if(c[k]!==undefined) mem[k]=c[k]; });
          if(c.products_meta&&typeof c.products_meta.total==='number'){
            mem['products_meta']=c.products_meta;
            // Restaura cedo o estado do indice leve: visitante que ja sabia da
            // existencia do indice volta a ler os documentos enxutos desde a
            // PRIMEIRA consulta (vitrine/destaques), sem esperar o meta chegar.
            mem['_idxComplete']=!!(typeof c.products_meta.idxTotal==='number'&&c.products_meta.idxTotal===c.products_meta.total);
          }
          has=true;
        }
      }
    }catch(e){}
    var partialCalls=0;
    function notifyPartial(){
      if(partialCalls>=2) return;
      partialCalls++;
      try{ if(typeof onPartial==='function') onPartial(); }catch(e){}
    }
    try{
      var meta=await _idb.get(IDB_META_KEY);
      if(meta&&typeof meta.chunks==='number'&&meta.chunks>0&&has){
        // Formato em blocos: entrega o primeiro bloco (primeira tela) e segue
        // lendo o restante sem bloquear a interface.
        var list=[];
        var okAll=true;
        for(var c=0;c<meta.chunks;c++){
          if(_productsLoadGen!==0) break; // carga de rede ja assumiu: nao sobrescrever
          var rec=await _idb.get('catalog_c'+c);
          if(!Array.isArray(rec)){ okAll=false; break; }
          list=list.concat(rec);
          if(c===0){
            mem['products']=list.slice();
            _bumpProductsVersion();
            notifyPartial();
          }
        }
        if(okAll&&list.length){
          mem['products']=list;
          _bumpProductsVersion();
          notifyPartial(); // avisa que o catalogo do cache esta completo
          _idbChunkCount=meta.chunks;
          // Retoma a varredura da proxima visita a partir do ultimo produto salvo.
          if(meta.cursor&&meta.cursor.id) _catalogCursor=meta.cursor;
          if(meta.sync){
            _cacheSync={
              rev:(meta.sync.rev===undefined?null:meta.sync.rev),
              wm:Number(meta.sync.wm)||0,
              ts:Number(meta.sync.ts)||Number(meta.ts)||0
            };
            mem['products_rev']=_cacheSync.rev;
            mem['products_wm']=_cacheSync.wm;
          }
          has=true;
        }else if(!list.length){
          mem['products']=[];
        }
      }else{
        // Formato antigo (registro unico 'catalog'): le e migra para blocos no
        // proximo saveCache, sem forcar uma recarga completa do catalogo.
        var legacy=await _idb.get(IDB_LEGACY_KEY);
        if(legacy&&Array.isArray(legacy.products)&&legacy.products.length&&has){
          mem['products']=legacy.products;
          _bumpProductsVersion();
          if(legacy.sync){
            _cacheSync={
              rev:(legacy.sync.rev===undefined?null:legacy.sync.rev),
              wm:Number(legacy.sync.wm)||0,
              ts:Number(legacy.sync.ts)||Number(legacy.ts)||0
            };
            mem['products_rev']=_cacheSync.rev;
            mem['products_wm']=_cacheSync.wm;
          }
          has=true;
          _idbLegacyPending=true;
          _idbMarkDirty(-1); // migra tudo para o formato em blocos
          notifyPartial();
        }
      }
    }catch(e){}
    // Com o catalogo vindo do cache, marca o baseline do admin para que o
    // primeiro "salvar" (flushProducts) grave apenas o que mudou; sem isso,
    // o diff ficaria vazio e o catalogo inteiro seria reescrito.
    if(Array.isArray(mem['products'])&&mem['products'].length) resetProductsBaseline();
    return has;
  }

  function defaultFor(key){
    switch(key){
      // IMPORTANTE: nunca exibir produtos de exemplo como se fossem reais.
      // Se o Firestore nao respondeu/vazio, o catalogo fica vazio.
      case 'products': return [];
      case 'orders':   return [];
      case 'customers':return [];
      case 'users':    return [];
      case 'categories':return [];
      case 'promos':   return [];
      case 'events':   return [];
      case 'news':     return [];
      case 'highlights':return [];
      case 'testimonials':return [];
      case 'cart':     return [];
      case 'currentUser': return null;
      case 'filters':  return {category:'',species:'',brand:'',search:'',sort:'views'};
    }
    return null;
  }

  function docRef(key){
    if(!fire.db) return null;
    try{ return fire.db.collection('agrovel_data').doc(key); }catch(e){ return null; }
  }

  async function _fetchOne(key){
    try{
      const ref = docRef(key);
      if(!ref){ mem[key]=defaultFor(key); return false; }
      const snap = await _withRetry(function(){return ref.get();}, 'dados ('+key+')');
      const data = (snap.exists && snap.data()) ? snap.data() : {};
      if(data.v!==undefined){
        mem[key] = data.v;
      } else {
        mem[key] = defaultFor(key);
      }
      // "promos" restaurado do localStorage pode estar velho; a migracao de
      // midia so pode rodar depois desta leitura do servidor.
      if(key==='promos') mem['_promosFresh']=true;
      return true;
    }catch(err){
      console.error('FB load '+key, err);
      mem[key] = defaultFor(key);
      return false;
    }
  }

  // Ordem de carregamento em fases, para o site aparecer o mais rapido possivel.
  // Cada bloco renderiza por conta propria assim que o SEU dado chega; nenhum
  // bloco espera os outros - o mais lento nao atrasa popup, carrossel nem grade:
  //  FASE 0 - vitrine inicial (15 mais visualizados + lote alfabetico) disparada
  //           de imediato; a grade aparece assim que os mais visualizados chegam.
  //  FASE 3 - catalogo (reaproveita a vitrine da FASE 0) disparado de imediato,
  //           sem esperar promocoes, destaques, categorias ou meta.
  //  FASE 1 - popup de promocoes, destaques (consulta dedicada), categorias,
  //           highlights e meta: cada consulta renderiza o seu proprio bloco
  //           quando chega (popup, carrossel, menus, contadores).
  //  FASE 2 - demais dados leves (usuarios, carrinho, depoimentos), tambem
  //           independentes da vitrine.
  async function loadCritical(onPromoReady, onStageReady){
    mem['_loading']=true;
    mem['_loadError']=false;
    const gen = ++_productsLoadGen;
    _productsComplete=false;

    // FASE 0: dispara a vitrine inicial de imediato. Com cache local o caminho
    // rapido (_tryCachedCatalog) cuida de tudo e nada e disparado aqui.
    if(!(Array.isArray(mem['products'])&&mem['products'].length)){
      try{ _topViewedSeed(gen); }catch(e){}
      try{ _alphaBatchSeed(gen); }catch(e){}
    }

    // FASE 3 de imediato: o download do catalogo nao espera nenhum outro bloco.
    // (startCatalog e idempotente por geracao: fechar o popup depois vira no-op.)
    startCatalog();

    // FASE 1: cada consulta dispara o render do SEU bloco assim que chega, sem
    // esperar as demais. O popup abre com as promocoes; o carrossel atualiza
    // com os destaques/highlights; os menus com as categorias; os contadores
    // com o meta (loadProductsMeta notifica por conta propria).
    const promoJob = _fetchOne('promos').then(function(){
      if(typeof onPromoReady==='function'){
        try{onPromoReady();}catch(e){}
      }
      saveCache();
    }).catch(function(){});
    const featuredJob = _fetchFeaturedProducts(gen).then(function(){ saveCache(); }).catch(function(){});
    const categoriesJob = _fetchOne('categories').then(function(){
      try{ renderCategoryNavs(); }catch(e){}
      saveCache();
    }).catch(function(){});
    const highlightsJob = _fetchOne('highlights').then(function(){
      try{ notifyHighlightsLoaded(); }catch(e){}
      saveCache();
    }).catch(function(){});
    const metaJob = loadProductsMeta();

    // FASE 2 em paralelo com a FASE 1: dados leves restantes.
    const restJob = Promise.all([
      _fetchOne('users'),
      _fetchOne('cart'),
      _fetchOne('testimonials')
    ]);

    // Render de consolidacao ao terminar a FASE 1. Como cada bloco ja renderizou
    // por conta propria, este passo so garante o estado final (ex.: telas de
    // blog/admin) sem bloquear nenhum bloco individualmente.
    await Promise.all([promoJob, featuredJob, categoriesJob, highlightsJob, metaJob]);
    if(_productsLoadGen!==gen) return;
    saveCache();
    if(typeof onStageReady==='function'){
      try{onStageReady();}catch(e){}
    }

    await restJob;
    mem['_productsReady']=true;
    saveCache();
  }

  // Dados "de tela": so sao baixados quando a tela que os usa e aberta.
  // Antes, news (466 KB), orders e customers vinham em TODA visita, mesmo no
  // catalogo. O checkout e o painel chamam _ensureData antes de usar.
  const _dataJobs={};
  const _dataStatus={}; // undefined | 'loading' | 'ok' | 'error'
  // Carrega sob demanda e devolve true SOMENTE quando todas as chaves pedidas
  // vieram do servidor com sucesso. Quem grava arrays inteiros (pedidos,
  // clientes, noticias) deve esperar esse true antes de salvar.
  function ensureData(keys){
    const list=(Array.isArray(keys)?keys:[keys]).filter(function(k){return COLL.indexOf(k)>=0});
    if(!fire.db) return Promise.resolve(list.every(function(k){return _dataStatus[k]==='ok';}));
    const jobs=[];
    list.forEach(function(k){
      if(_dataStatus[k]==='ok') return;
      if(!_dataJobs[k]){
        _dataStatus[k]='loading';
        _dataJobs[k]=_fetchOne(k).then(function(ok){
          _dataStatus[k]=(ok===false)?'error':'ok';
          delete _dataJobs[k];
        });
      }
      jobs.push(_dataJobs[k]);
    });
    return Promise.all(jobs).then(function(){
      return list.every(function(k){return _dataStatus[k]==='ok';});
    });
  }
  function ensureNews(){
    return ensureData('news').then(function(ok){
      if(ok) mem['_newsReady']=true;
      if(ok) saveCache();
      return ok;
    });
  }

  async function loadBackground(){
    // Somente eventos: eles alimentam o ranking "mais vistos" do catalogo.
    // news/orders/customers sao carregados por _ensureData() na tela certa.
    await loadEvents();
    saveCache();
  }

  async function loadAll(){
    mem['_loading']=true;
    mem['_loadError']=false;
    const jobs = COLL.filter(function(k){return k!=='products'&&k!=='events'}).map(_fetchOne);
    jobs.push(loadProducts());
    jobs.push(loadEvents());
    await Promise.all(jobs);
    mem['_loading']=false;
    mem['_productsReady']=true;
    mem['_newsReady']=true;
  }

  function clearProductsError(){
    if(mem['_loadError']==='products') mem['_loadError']=false;
  }

  async function loadEvents(){
    if(!fire.db){ mem['events']=defaultFor('events'); return; }
    try{
      const ref = fire.db.collection('agrovel_data').doc('events');
      const s = await ref.get();
      if(s.exists){
        const data = s.data()||{};
        if(Array.isArray(data.v)&&data.v.length){
          const col = eventsCol();
          const batch = fire.db.batch();
          data.v.forEach(function(e){ if(e&&e.id) batch.set(col.doc(e.id), e); });
          await batch.commit();
        }
        await ref.delete();
      }
    }catch(e){ console.error('FB migrate events legacy', e); }
    try{
      const col = eventsCol();
      const snap = await col.orderBy('ts','asc').get();
      const arr = snap.docs.map(function(d){return d.data()});
      mem['events'] = arr.length>10000 ? arr.slice(arr.length-10000) : arr;
      Object.keys(_eventsBaseline).forEach(function(k){delete _eventsBaseline[k]});
      mem['events'].forEach(function(e){ if(e&&e.id) _eventsBaseline[e.id]=JSON.stringify(e); });
      if(typeof invalidateViewCountsCache==='function') invalidateViewCountsCache();
    }catch(e){
      console.error('FB load events items', e);
      mem['events'] = defaultFor('events');
      Object.keys(_eventsBaseline).forEach(function(k){delete _eventsBaseline[k]});
    }
  }

  function flushKey(key){
    timers[key]=null;
    if(key==='products') return;
    if(agrovelWritesDisabled()){ delete pending[key]; return; }
    if(key==='events') return flushEvents();
    if(!(key in pending)) return;
    const val=pending[key];
    delete pending[key];
    const ref=docRef(key);
    if(!ref) return;
    ref.set({v:val}).catch(function(err){
      console.error('FB write '+key, err);
      setTimeout(function(){showToast('Erro ao salvar "'+key+'" no Firebase. Verifique sua conexao.','error')},10);
    });
  }

  function flushEvents(){
    if(agrovelWritesDisabled()){ delete pending['events']; return; }
    if(!fire.db){ delete pending['events']; return; }
    const val = pending['events'];
    delete pending['events'];
    if(!Array.isArray(val)) return;
    const col = eventsCol();
    if(!col) return;
    const writes = [];
    val.forEach(function(e){
      if(!e||!e.id) return;
      const s = JSON.stringify(e);
      if(_eventsBaseline[e.id]===s) return;
      writes.push(e);
    });
    if(!writes.length) return;
    const chunks = []; var i;
    for(i=0;i<writes.length;i+=450) chunks.push(writes.slice(i,i+450));
    Promise.all(chunks.map(function(chunk){
      const batch = fire.db.batch();
      chunk.forEach(function(e){ batch.set(col.doc(e.id), e); });
      return batch.commit();
    })).then(function(){
      writes.forEach(function(w){ _eventsBaseline[w.id]=JSON.stringify(w); });
    }).catch(function(err){
      console.error('FB write events', err);
      setTimeout(function(){showToast('Erro ao salvar "events" no Firebase. Verifique sua conexao.','error')},10);
    });
  }

  const productsCol = function(){ return fire.db? fire.db.collection('agrovel_data').doc('products').collection('items') : null; };
  // Colecao INDICE: guarda apenas os campos leves usados na grade/busca
  // (nome, preco, categoria, marca, thumb, etc). O documento completo continua
  // na colecao 'products' e so e baixado na pagina de detalhe/edicao.
  const indexCol = function(){ return fire.db? fire.db.collection('agrovel_data').doc('products_index').collection('items') : null; };
  // Decide de onde o catalogo e lido: do indice leve quando ele esta completo
  // (products_meta.idxTotal == products_meta.total); senao da colecao completa.
  function _catalogReadCol(){
    if(mem['_idxComplete']){
      var ic=indexCol();
      if(ic) return ic;
    }
    return productsCol();
  }
  const _productsBaseline = {};
  let _productsDirty = false;
  // Versao do catalogo em memoria: incrementa a cada mudanca real na lista.
  // Usada para invalidar caches derivados (filtro/ordenacao da grade).
  let _productsVersion = 0;
  function _bumpProductsVersion(){ _productsVersion++; }
  // Leitura paginada no Firestore: a primeira carga traz um lote pequeno
  // para o catalogo aparecer rapido; o restante carrega em segundo plano,
  // em blocos, sem travar a tela.
  // A busca e SEMPRE feita por ordem de nome (ordem alfabetica), igual a
  // ordem de exibicao do catalogo: assim cada lote novo so acrescenta itens
  // no FIM da lista ja visivel e nada pula/muda de lugar na tela do usuario.
  const PRODUCTS_FIRST_BATCH = 15;
  // Tamanho do lote da paginacao do catalogo. Valor fixo: as fotos ja ficam
  // no Storage (o Firestore guarda apenas as URLs leves), entao o tamanho do
  // lote nao precisa mais ser ajustado em tempo real pela conexao.
  const PRODUCTS_PAGE_SIZE = 150;
  // Vitrine de destaques: busca dedicada e paralela ao primeiro lote, para o
  // carrossel abrir ja completo (ate 5 slides) em vez de 1/5 enquanto o
  // restante do catalogo termina de chegar em segundo plano. Fica FORA de
  // mem['products'] para nao quebrar a ordem alfabetica do catalogo.
  const PRODUCTS_FEATURED_BATCH = 7;
  // Ranking de mais visualizados: consulta dedicada, disparada em paralelo com
  // a FASE 1 (sem esperar o popup). Traz a vitrine inicial enquanto o restante
  // do catalogo continua chegando em lotes, em segundo plano. O limite e igual
  // ao CATALOG_PAGE_SIZE (15): a primeira tela precisa exatamente disso, e
  // cada documento a menos e banda que nao disputa com as demais consultas.
  const PRODUCTS_TOP_VIEWED = 15;
  let _topViewed = [];
  let _topViewedReady = false;
  let _topViewedFromViews = true;
  let _topViewedGen = 0;
  // De onde veio a lista inicial exibida: 'views' (mais visualizados, consulta
  // separada) ou 'name' (primeiro lote alfabetico, quando o ranking esta vazio).
  let _catalogSeedMode = null;
  let _catalogRunningGen = -1;
  let _productsLoadGen = 0;
  let _productsComplete = false;
  let _featuredProducts = [];
  const _productLoadErrors = {};
  // Progresso da varredura sequencial do catalogo: ultimo documento ja baixado
  // ({byName,name,id,rev}), persistido no meta do IndexedDB para retomar o
  // download de onde parou na proxima visita (somente com a revisao inalterada).
  let _catalogCursor = null;

  function appendProducts(arr){
    const cur = Array.isArray(mem['products'])?mem['products']:[];
    const seen = {};
    cur.forEach(function(p){ if(p&&p.id) seen[p.id]=1; });
    const add = [];
    arr.forEach(function(p){
      if(!p||!p.id) return;
      if(seen[p.id]) return;
      seen[p.id]=1; add.push(p);
      _productsBaseline[p.id]=JSON.stringify(p);
    });
    if(add.length){
      mem['products'] = cur.concat(add);
      _markProductsChanged(cur.length, mem['products'].length);
    }
  }

  async function loadProduct(id){
    var key=String(id||'');
    if(!key) return false;
    delete _productLoadErrors[key];
    if(!fire.db){
      _productLoadErrors[key]=true;
      return false;
    }
    try{
      const col=productsCol();
      const snap=await col.doc(key).get();
      if(!snap.exists) return false;
      const p=snap.data()||{};
      p.id=key;
      const cur=Array.isArray(mem['products'])?mem['products']:[];
      var index=-1;
      for(var i=0;i<cur.length;i++){
        if(cur[i]&&cur[i].id===key){ index=i; break; }
      }
      if(index>=0){
        mem['products'][index]=p;
        _markProductsChanged(index, index+1);
      }else{
        appendProducts([p]);
      }
      _productsBaseline[key]=JSON.stringify(p);
      clearProductsError();
      saveCache();
      return true;
    }catch(e){
      console.error('FB load product '+key, e);
      _productLoadErrors[key]=true;
      return false;
    }
  }

  function recomputeProductsMeta(){
    const list = Array.isArray(mem['products'])?mem['products']:[];
    const cats={}, species={}, brands={};
    let total=0, active=0;
    list.forEach(function(p){
      if(!p) return;
      total++;
      if(p.active!==false){
        active++;
        if(p.category) cats[p.category]=(cats[p.category]||0)+1;
        if(p.species) species[p.species]=(species[p.species]||0)+1;
        if(p.brand) brands[p.brand]=(brands[p.brand]||0)+1;
      }
    });
    const m={total:total, active:active, cats:cats, species:species, brands:brands};
    // Preserva a informacao de completude do indice leve: se esta sessao sabe
    // que ele esta completo, grava idxTotal; senao mantem o valor existente
    // (nunca remove o marcador de quem nao administra o indice).
    if(mem['_idxComplete']) m.idxTotal=total;
    else if(mem['products_meta']&&typeof mem['products_meta'].idxTotal==='number') m.idxTotal=mem['products_meta'].idxTotal;
    mem['products_meta']=m;
    return m;
  }

  function persistProductsMeta(){
    try{
      if(!fire.db) return;
      const ref = fire.db.collection('agrovel_data').doc('products_meta');
      const m = recomputeProductsMeta();
      // mergeFields (em vez de merge:true) para gravar apenas os contadores:
      // um visitante que ainda nao sabe do indice NAO PODE apagar/regravar o
      // idxTotal (era assim que uma sessao antiga voltava o indice para 928).
      const fields=['v.total','v.active','v.cats','v.species','v.brands'];
      const payload={total:m.total,active:m.active,cats:m.cats,species:m.species,brands:m.brands};
      if(mem['_idxComplete']){
        payload.idxTotal=m.total;
        fields.push('v.idxTotal');
      }
      ref.set({v:payload},{mergeFields:fields}).catch(function(err){ console.error('FB write products_meta', err); });
    }catch(e){ console.error('FB write products_meta', e); }
  }

  async function loadProductsMeta(){
    try{
      if(!fire.db) return;
      const ref = fire.db.collection('agrovel_data').doc('products_meta');
      const snap = await _withRetry(function(){return ref.get();}, 'products_meta');
      const data = (snap.exists && snap.data()) ? snap.data() : {};
      if(data && data.v && typeof data.v.total==='number'){
        mem['products_meta'] = data.v;
        try{ if(typeof notifyProductsMetaLoaded==='function') notifyProductsMetaLoaded(); }catch(e){}
      }
      // Indice leve completo? (idxTotal == total). Decide se o catalogo e lido
      // da colecao enxuta (products_index) ou da colecao completa (products).
      mem['_idxComplete']=!!(data&&data.v&&typeof data.v.idxTotal==='number'&&data.v.idxTotal===data.v.total);
      // Estado da sincronizacao incremental (revisao + marco temporal + ids
      // excluidos). Doc antigo (sem patch) cai em rev=null.
      mem['products_rev'] = (data.rev===undefined?null:data.rev);
      mem['products_wm'] = _tsMs(data.updatedAt);
      mem['products_deleted'] = Array.isArray(data.deleted)?data.deleted:[];
      // Marco de reset do ranking de visualizacoes. Fica na raiz do documento
      // (fora do mapa "v") justamente para nao ser apagado pelo recalculo de
      // total/categorias/marcas. Nunca toca nos documentos dos produtos.
      _applyViewsResetAt(data.viewsResetAt, false);
    }catch(e){ console.error('FB load products_meta', e); }
  }

  // Valida o progresso persistido para retomar a varredura sequencial: so vale
  // com a MESMA revisao (nada mudou antes do cursor), mesma ordenacao e cache
  // local ainda incompleto. Caso contrario, varre do inicio (seguro).
  function _validCatalogCursor(byName){
    var c=_catalogCursor;
    if(!c||!c.id) return null;
    if(!!c.byName!==!!byName) return null;
    var rev=_normRev(mem['products_rev']);
    if(rev===null||_normRev(c.rev)!==rev) return null;
    if(byName&&c.name===undefined) return null;
    var meta=mem['products_meta'];
    var total=(meta&&typeof meta.total==='number')?meta.total:0;
    var have=Array.isArray(mem['products'])?mem['products'].length:0;
    if(total>0&&have>=total) return null;
    return c;
  }

  // Tempo maximo e tentativas das consultas ao Firestore: um transporte
  // travado (ex.: ping do canal bloqueado por adblocker) nao pode congelar a
  // carga para sempre; ao esgotar, o erro sobe e o usuario retoma de onde parou.
  var _queryTimeoutMs=60000;
  var _queryTries=2;
  function _withRetry(fn, label){
    function attempt(n){
      return new Promise(function(resolve,reject){
        var finished=false;
        var timer=setTimeout(function(){
          if(finished) return; finished=true;
          reject(new Error('tempo esgotado'));
        },_queryTimeoutMs);
        fn().then(function(v){
          if(finished) return; finished=true; clearTimeout(timer); resolve(v);
        },function(err){
          if(finished) return; finished=true; clearTimeout(timer); reject(err);
        });
      }).catch(function(err){
        if(n<=1) throw err;
        try{ console.warn('Agrovel: '+(label||'consulta')+' falhou, tentando novamente... ('+((err&&err.message)||err)+')'); }catch(e){}
        return new Promise(function(res){setTimeout(res,1500);}).then(function(){return attempt(n-1);});
      });
    }
    return attempt(_queryTries);
  }

  // Lista fria do catalogo: pagina o restante em segundo plano, anexando apenas
  // o que ainda nao esta em memoria (dedupe por id). Serve tanto para o seed
  // alfabetico (startAfterDoc = ultimo do primeiro lote) quanto para o seed dos
  // mais visualizados (startAfterDoc = null, varre do inicio). resumeCursor
  // continua exatamente do ultimo produto persistido (mesma ordem name+id).
  async function _loadRemainingPages(col, gen, byName, startAfterDoc, resumeCursor){
    try{
      var last = startAfterDoc || null;
      var resume = (!last && resumeCursor) ? resumeCursor : null;
      while(true){
        if(_productsLoadGen!==gen) return;
        const limit = PRODUCTS_PAGE_SIZE;
        var q;
        if(resume){
          // O cursor do documentId precisa ser a STRING do id (o SDK recusa
          // DocumentReference em startAfter: "Expected a string for document ID").
          q = byName
            ? col.orderBy('name').orderBy(firebase.firestore.FieldPath.documentId()).startAfter(resume.name, String(resume.id)).limit(limit)
            : col.orderBy(firebase.firestore.FieldPath.documentId()).startAfter(String(resume.id)).limit(limit);
        }else{
          q = byName
            ? (last ? col.orderBy('name').startAfter(last).limit(limit) : col.orderBy('name').limit(limit))
            : (last ? col.orderBy(firebase.firestore.FieldPath.documentId()).startAfter(last).limit(limit) : col.orderBy(firebase.firestore.FieldPath.documentId()).limit(limit));
        }
        var snap;
        try{
          snap = await _withRetry(function(){return q.get();}, 'catalogo');
        }catch(err){
          if(resume){
            // Retomada indisponivel (ex.: consulta recusada): refaz do inicio.
            console.warn('Catalogo: retomada indisponivel, varrendo do inicio ('+((err&&err.message)||err)+')');
            resume=null; last=null;
            continue;
          }
          throw err;
        }
        if(_productsLoadGen!==gen) return;
        if(snap.empty) break;
        appendProducts(snap.docs.map(function(d){return d.data()}));
        last = snap.docs[snap.docs.length-1];
        var lastData=(last.data&&last.data())||{};
        _catalogCursor={byName:!!byName,name:lastData.name,id:String(last.id),rev:_normRev(mem['products_rev'])};
        resume=null;
        _scheduleIdbSave(); // persiste o progresso (blocos + cursor) sem bloquear
        try{ if(typeof notifyProductsGrew==='function') notifyProductsGrew(); }catch(e){}
        if(snap.size<limit) break;
      }
      if(_productsLoadGen===gen){
        _productsComplete=true;
        _catalogCursor=null;
        recomputeProductsMeta();
        persistProductsMeta();
        _updateCacheSync();
        saveCache();
        _saveIdbCatalog(true); // varredura concluida: grava os blocos finais
        startMetaListener();
        try{ if(typeof notifyProductsFullyLoaded==='function') notifyProductsFullyLoaded(); }catch(e){}
      }
    }catch(e){
      console.error('FB load products pages', e);
      if(_productsLoadGen===gen){
        mem['_loadError']='products';
        try{ if(typeof notifyProductsFullyLoaded==='function') notifyProductsFullyLoaded(); }catch(e){}
      }
    }
  }

  async function _reconcileLegacy(col, gen){
    try{
      if(!fire.db) return;
      const ref = fire.db.collection('agrovel_data').doc('products');
      const s = await ref.get();
      if(!s.exists) return;
      const data = s.data()||{};
      if(!Array.isArray(data.v)||!data.v.length) return;
      const have = {};
      Array.isArray(mem['products'])&&mem['products'].forEach(function(p){ if(p&&p.id) have[p.id]=1; });
      const extra = data.v.filter(function(p){ return p&&p.id&&!have[p.id]; });
      if(!extra.length){
        try{ await ref.delete(); }catch(e){}
        return;
      }
      appendProducts(extra);
      clearProductsError();
      let i;
      const FV=firebase.firestore.FieldValue;
      for(i=0;i<extra.length;i+=450){
        const batch = fire.db.batch();
        extra.slice(i,i+450).forEach(function(p){ batch.set(col.doc(p.id), Object.assign({},p,{updatedAt:FV.serverTimestamp()})); });
        await batch.commit();
      }
      _touchMetaRevision(extra.map(function(p){return p.id}), null);
      try{ await ref.delete(); }catch(e){}
      if(_productsLoadGen===gen){
        recomputeProductsMeta();
        persistProductsMeta();
        saveCache();
        try{ if(typeof notifyProductsGrew==='function') notifyProductsGrew(); }catch(e){}
      }
    }catch(e){ console.error('FB reconcile legacy', e); }
  }

  // ============================================================
  // SINCRONIZACAO INCREMENTAL (revisao + delta)
  // O listener da colecao inteira foi substituido: um onSnapshot na colecao
  // baixava TODOS os documentos de novo a cada abertura. Agora escutamos so o
  // documento pequeno products_meta; quando a revisao muda, baixamos apenas os
  // produtos alterados desde o ultimo marco (updatedAt >= watermark).
  // ============================================================
  let _metaListener = null;
  let _deltaSyncTimer = null;
  let _deltaSyncRunning = false;

  function _normRev(v){ return (v===undefined)?null:v; }

  // Aplica em mem['products'] o delta (upsert por id, ordenando por nome) e
  // remove ids tombados. Substitui (nao so acrescenta), pois produto editado
  // precisa refletir o novo conteudo na hora.
  function mergeProducts(updates, deletedIds){
    let cur = Array.isArray(mem['products'])?mem['products']:(mem['products']=[]);
    let changed=false, i, p;
    if(Array.isArray(deletedIds)&&deletedIds.length){
      const del={};
      deletedIds.forEach(function(id){ del[String(id)]=1; });
      const kept=[];
      for(i=0;i<cur.length;i++){
        p=cur[i];
        if(p&&p.id&&del[p.id]){ delete _productsBaseline[p.id]; changed=true; }
        else kept.push(p);
      }
      if(kept.length!==cur.length) cur=kept;
    }
    const idx={};
    cur.forEach(function(cp,j){ if(cp&&cp.id) idx[cp.id]=j; });
    (updates||[]).forEach(function(nu){
      if(!nu||!nu.id) return;
      if(idx[nu.id]!==undefined){ cur[idx[nu.id]]=nu; }
      else { idx[nu.id]=cur.length; cur.push(nu); }
      _productsBaseline[nu.id]=JSON.stringify(nu);
      changed=true;
    });
    if(changed&&cur.length>1) cur.sort(compareByName);
    mem['products']=cur;
    if(changed) _markProductsChanged(-1);
    return changed;
  }

  function _maxProductUpdatedAt(){
    const list=Array.isArray(mem['products'])?mem['products']:[];
    let max=0;
    for(let i=0;i<list.length;i++){
      const t=_tsMs(list[i]&&list[i].updatedAt);
      if(t>max) max=t;
    }
    return max;
  }

  // Atualiza o marco do cache de forma monotona (nunca retrocede).
  // O watermark usa SOMENTE relogio do servidor (updatedAt do meta e dos
  // produtos), para nao depender do relogio do aparelho do visitante.
  function _updateCacheSync(){
    const prevWm=_cacheSync?_cacheSync.wm:0;
    _cacheSync={
      rev:_normRev(mem['products_rev']),
      wm:Math.max(prevWm,_tsMs(mem['products_wm']),_maxProductUpdatedAt()),
      ts:Date.now()
    };
  }

  // Listener leve do meta: mantem revisao/marco/tombstones em dia e dispara o
  // delta em tempo real quando o admin altera o catalogo.
  function startMetaListener(){
    if(!fire.db||_metaListener) return;
    try{
      _metaListener=fire.db.collection('agrovel_data').doc('products_meta').onSnapshot(function(snap){
        try{
          if(!snap.exists) return;
          const data=snap.data()||{};
          if(data.v&&typeof data.v.total==='number'){
            mem['products_meta']=data.v;
            mem['_idxComplete']=!!(typeof data.v.idxTotal==='number'&&data.v.idxTotal===data.v.total);
            try{ if(typeof notifyProductsMetaLoaded==='function') notifyProductsMetaLoaded(); }catch(e){}
          }
          mem['products_wm']=_tsMs(data.updatedAt);
          mem['products_deleted']=Array.isArray(data.deleted)?data.deleted:[];
          // Outro administrador pode resetar o ranking enquanto este cliente
          // esta aberto: aplica o marco na hora e reordena a vitrine.
          _applyViewsResetAt(data.viewsResetAt, true);
          const revChanged=(_normRev(data.rev)!==_normRev(mem['products_rev']));
          mem['products_rev']=_normRev(data.rev);
          if(revChanged&&_productsComplete&&!_productsDirty&&_catalogRunningGen===_productsLoadGen){
            _scheduleDeltaSync();
          }
        }catch(e){ console.error('FB meta listener', e); }
      }, function(err){
        console.error('FB meta listener error', err);
      });
    }catch(e){ console.error('FB meta listener setup', e); }
  }

  function _scheduleDeltaSync(){
    if(_deltaSyncTimer) clearTimeout(_deltaSyncTimer);
    _deltaSyncTimer=setTimeout(function(){
      _deltaSyncTimer=null;
      if(!_productsComplete||_productsDirty) return;
      const gen=_productsLoadGen;
      _syncDeltaFromMeta(gen).then(function(ok){
        if(!ok||_productsLoadGen!==gen) return;
        recomputeProductsMeta();
        saveCache();
        try{ if(typeof notifyProductsGrew==='function') notifyProductsGrew(); }catch(e){}
      }).catch(function(){});
    },250);
  }

  // Baixa apenas os produtos com updatedAt >= watermark. Repete a rodada se a
  // revisao mudar durante o processo (admin editando enquanto sincroniza),
  // garantindo que ao final o cache corresponde exatamente a revisao adotada.
  // Retorna true quando o cache local esta alinhado; false quando nao foi
  // possivel (rede/permissao) - o chamador entao faz a carga completa.
  async function _syncDeltaFromMeta(gen){
    if(_deltaSyncRunning) return false;
    if(_productsDirty) return false;
    if(!fire.db) return false;
    const col=_catalogReadCol();
    if(!col) return false;
    _deltaSyncRunning=true;
    try{
      for(let round=0;round<4;round++){
        if(_productsLoadGen!==gen) return true;
        const revBefore=_normRev(mem['products_rev']);
        const wm=_tsMs(_cacheSync&&_cacheSync.wm);
        const deleted=Array.isArray(mem['products_deleted'])?mem['products_deleted'].slice():[];
        let last=null;
        while(true){
          let q=col.where('updatedAt','>=',new Date(wm)).orderBy('updatedAt').limit(PRODUCTS_PAGE_SIZE);
          if(last) q=q.startAfter(last);
          const snap=await _withRetry(function(){return q.get();}, 'delta');
          if(_productsLoadGen!==gen) return true;
          if(snap.empty) break;
          mergeProducts(snap.docs.map(function(d){ return d.data(); }), null);
          last=snap.docs[snap.docs.length-1];
          if(snap.size<PRODUCTS_PAGE_SIZE) break;
        }
        if(deleted.length) mergeProducts(null, deleted);
        if(_normRev(mem['products_rev'])===revBefore){
          _updateCacheSync();
          return true;
        }
      }
      return false;
    }catch(e){
      console.error('FB delta sync', e);
      return false;
    }finally{
      _deltaSyncRunning=false;
    }
  }

  // Caminho rapido do catalogo: com cache local completo e revisao identica,
  // NAO baixa nenhum produto (so o doc meta, 1 leitura). Se a revisao mudou,
  // aplica o delta antes de liberar a tela.
  async function _tryCachedCatalog(gen){
    try{
      if(!fire.db) return false;
      const meta=mem['products_meta'];
      if(!Array.isArray(mem['products'])||!mem['products'].length||!meta||typeof meta.total!=='number') return false;
      if(!_cacheSync) return false;
      if(_productsDirty) return false;
      if(!_cacheSync.ts||(Date.now()-_cacheSync.ts)>FULL_RESYNC_MAX_MS) return false;
      // Revisao mudou (produto novo/editado/excluido pelo admin): aplica o
      // delta ANTES da conferencia de contagem - e o delta que traz os novos
      // e remove os tombstones.
      if(_normRev(_cacheSync.rev)!==_normRev(mem['products_rev'])){
        const ok=await _syncDeltaFromMeta(gen);
        if(_productsLoadGen!==gen) return true;
        if(!ok) return false;
      }
      // Conferencia de contagem: se o total do banco nao bate com o cache
      // local (mudanca perdida/fora do admin), faz a carga completa.
      const list=Array.isArray(mem['products'])?mem['products']:[];
      if(!list.length||list.length!==meta.total) return false;
      _productsComplete=true;
      mem['_loading']=false;
      mem['_loadError']=false;
      // O catalogo em memoria ja esta em sincronia com o servidor (revisao e
      // contagem conferidas): renova o baseline do admin, tambem para o caso
      // do delta acima ter trocado produtos.
      resetProductsBaseline();
      recomputeProductsMeta();
      // Recalcula o marco a partir do estado atual (revisao + watermark),
      // renovando tambem a janela do resync completo periodico.
      _updateCacheSync();
      _catalogCursor=null;
      saveCache();
      startMetaListener();
      try{ if(typeof notifyProductsFullyLoaded==='function') notifyProductsFullyLoaded(); }catch(e){}
      try{ if(typeof notifyProductsGrew==='function') notifyProductsGrew(); }catch(e){}
      return true;
    }catch(e){
      console.error('FB cache+revisao', e);
      return false;
    }
  }

  // Somente os produtos marcados como destaque (limite da vitrine). Consulta
  // pequena e indexada: resolve muito antes do restante do catalogo. Fica em
  // um buffer proprio (fora de mem['products']) para o carrossel abrir completo
  // sem baguncar a ordem alfabetica da grade.
  async function _fetchFeaturedProducts(gen){
    _featuredProducts = [];
    if(!fire.db) return;
    try{
      // Colecao leve (products_index) quando o indice esta completo: o
      // carrossel so precisa de campos leves e abre bem mais rapido.
      const col = _catalogReadCol();
      const snap = await _withRetry(function(){return col.where('featured','==',true).limit(PRODUCTS_FEATURED_BATCH).get();}, 'destaques');
      if(_productsLoadGen!==gen) return;
      const list = snap.docs.map(function(d){return d.data()}).filter(function(p){return p&&p.id});
      list.sort(compareByName);
      _featuredProducts = list;
      try{ if(typeof notifyProductsGrew==='function') notifyProductsGrew(); }catch(e){}
    }catch(e){
      console.error('FB load featured products', e);
    }
  }

  // Consulta separada (indice simples, campo "views"): os produtos mais
  // visualizados do site. Esta passa a ser a PRIMEIRA consulta do catalogo,
  // substituindo o primeiro lote alfabetico: o resultado e exibido na hora.
  // Le da colecao leve (products_index) quando ela esta completa: os cards da
  // vitrine precisam apenas dos campos leves, e o documento enxuto abre a
  // primeira tela em uma fracao do tempo do documento completo.
  // Se nenhum produto tiver contador ainda, cai para o lote alfabetico. O
  // restante do catalogo continua chegando em segundo plano (_loadRemainingPages).
  async function _fetchTopViewed(gen){
    if(!fire.db){ _topViewedReady=true; return false; }
    const tgen=++_topViewedGen;
    try{
      const col=_catalogReadCol();
      // Depois de um reset por marco, os campos "views" antigos (inclusive a
      // copia no indice leve) nao representam mais a contagem atual. A vitrine
      // inicial cai para a ordem alfabetica; o ranking real e recalculado no
      // cliente com os eventos product_view posteriores ao marco.
      const viewsResetAt=_viewsResetAtMs();
      var snap;
      var list;
      if(viewsResetAt>0){
        snap=await _withRetry(function(){return col.orderBy('name').limit(PRODUCTS_TOP_VIEWED).get();}, 'mais vistos (reset)');
        if(_topViewedGen!==tgen) return false;
        list=snap.docs.map(function(d){return d.data()}).filter(function(p){return p&&p.id&&p.active!==false});
        _topViewedFromViews=false;
      }else{
        snap=await _withRetry(function(){return col.orderBy('views','desc').limit(PRODUCTS_TOP_VIEWED).get();}, 'mais vistos');
        if(_topViewedGen!==tgen) return false;
        list=snap.docs.map(function(d){return d.data()}).filter(function(p){return p&&p.id&&p.active!==false});
        if(list.length){
          _topViewedFromViews=true;
        }else{
          _topViewedFromViews=false;
          snap=await _withRetry(function(){return col.orderBy('name').limit(PRODUCTS_TOP_VIEWED).get();}, 'mais vistos (nome)');
          if(_topViewedGen!==tgen) return false;
          list=snap.docs.map(function(d){return d.data()}).filter(function(p){return p&&p.id&&p.active!==false});
        }
      }
      _topViewed=list;
      _topViewedReady=true;
      if(_productsLoadGen!==gen) return true;
      // Semeia a grade somente quando ainda nao ha catalogo em memoria (cache).
      if(!(Array.isArray(mem['products'])&&mem['products'].length)){
        mem['products']=list.slice();
        _markProductsChanged(-1);
        resetProductsBaseline();
        _catalogSeedMode=_topViewedFromViews?'views':'name';
        clearProductsError();
        mem['_loading']=false;
        saveCache();
        try{ if(typeof notifyProductsGrew==='function') notifyProductsGrew(); }catch(e){}
      }
      return true;
    }catch(e){
      console.error('FB load top viewed', e);
      _topViewed=[];
      _topViewedReady=true;
      return false;
    }
  }

  // Contador de visualizacao por produto. Escreve no proprio documento
  // (incremento atomico) para a consulta de ranking ser sempre uma leitura
  // simples ordenada. Falhas de permissao sao ignoradas: a vitrine apenas cai
  // para a ordem alfabetica.
  async function _addProductView(id){
    id=String(id||'');
    if(!id) return;
    var i, viewIdx=-1, list=Array.isArray(mem['products'])?mem['products']:[];
    for(i=0;i<list.length;i++){ if(list[i]&&list[i].id===id){ list[i].views=(Number(list[i].views)||0)+1; viewIdx=i; break; } }
    for(i=0;i<_featuredProducts.length;i++){ if(_featuredProducts[i]&&_featuredProducts[i].id===id){ _featuredProducts[i].views=(Number(_featuredProducts[i].views)||0)+1; } }
    for(i=0;i<_topViewed.length;i++){ if(_topViewed[i]&&_topViewed[i].id===id){ _topViewed[i].views=(Number(_topViewed[i].views)||0)+1; } }
    if(viewIdx>=0) _markProductsChanged(viewIdx, viewIdx+1);
    if(typeof invalidateViewCountsCache==='function') invalidateViewCountsCache();
    if(!fire.db) return;
    try{
      const col=productsCol();
      await col.doc(id).set({views: firebase.firestore.FieldValue.increment(1)},{merge:true});
      clearProductsError();
    }catch(e){ console.error('FB view increment', e); }
  }

  function resetProductsBaseline(){
    Object.keys(_productsBaseline).forEach(function(k){delete _productsBaseline[k]});
    (Array.isArray(mem['products'])?mem['products']:[]).forEach(function(p){ if(p&&p.id) _productsBaseline[p.id]=JSON.stringify(p); });
  }

  // FASE 3 (segundo plano): garante uma lista inicial (caso ainda nao exista) e
  // pagina o restante anexando o que falta. Nao e aguardado por quem ja esta
  // vendo a vitrine/popup.
  // seedInfo: opcional { list, startAfterDoc, byName } vindo de _fetchFirstAlphaBatch
  async function _loadCatalog(gen, seedInfo){
    if(!fire.db){ mem['products']=defaultFor('products'); mem['_loading']=false; return; }
    _productsComplete=false;
    try{
      const col = _catalogReadCol();
      var byName = true;
      var startAfterDoc = null;

      // Se ja temos seed (de _fetchTopViewed ou _fetchFirstAlphaBatch), pula o primeiro lote
      // e usa o startAfterDoc/byName do seedInfo para continuar a paginacao.
      const hasSeed = Array.isArray(mem['products']) && mem['products'].length > 0;

      if(!hasSeed && seedInfo && seedInfo.list && seedInfo.list.length > 0){
        // Seed do lote alfabetico (caso _fetchTopViewed nao tenha semeado)
        mem['products'] = seedInfo.list.slice();
        _markProductsChanged(-1);
        resetProductsBaseline();
        _catalogSeedMode = 'name';
        byName = seedInfo.byName;
        startAfterDoc = seedInfo.startAfterDoc;
        hasSeed = true;
      }

      if(!hasSeed){
        // Sem seed (ranking vazio/caminho admin): primeiro lote alfabetico.
        var first = await _withRetry(function(){return col.orderBy('name').limit(PRODUCTS_FIRST_BATCH).get();}, 'primeiros produtos');
        if(first.empty){
          // Salvaguarda: documento sem o campo "name" nao entra na ordenacao
          // por nome. Se nenhum veio, varre o catalogo por documentId.
          first = await _withRetry(function(){return col.orderBy(firebase.firestore.FieldPath.documentId()).limit(PRODUCTS_FIRST_BATCH).get();}, 'primeiros produtos');
          byName = false;
        }
        if(_productsLoadGen!==gen) return;
        if(!first.empty){
          mem['products'] = first.docs.map(function(d){return d.data()});
          _markProductsChanged(-1);
          resetProductsBaseline();
          _catalogSeedMode='name';
          startAfterDoc=first.docs[first.docs.length-1];
        }
      }else if(!seedInfo || !seedInfo.byName){
        // Ja ha seed (mais visualizados ou lote alfabetico ja aplicado):
        // descobre a ordenacao suportada se nao veio do seedInfo.
        var probe = await _withRetry(function(){return col.orderBy('name').limit(1).get();}, 'sondagem');
        if(_productsLoadGen!==gen) return;
        byName = !probe.empty;
      }
      clearProductsError();
      mem['_loading']=false;
      saveCache();
      try{ if(typeof notifyProductsGrew==='function') notifyProductsGrew(); }catch(e){}
      var resumeCursor=startAfterDoc?null:_validCatalogCursor(byName);
      if(resumeCursor){ try{ console.info('Catalogo: retomando download de onde parou (cache parcial).'); }catch(e){} }
      _loadRemainingPages(col, gen, byName, startAfterDoc, resumeCursor);
      _reconcileLegacy(productsCol(), gen);
      return;
    }catch(e){ console.error('FB load products sub', e); }
    try{
      const ref = fire.db.collection('agrovel_data').doc('products');
      const s = await ref.get();
      const data = (s.exists && s.data()) ? s.data() : {};
      if(Array.isArray(data.v) && data.v.length){
        mem['products'] = data.v;
        _markProductsChanged(-1);
        resetProductsBaseline();
        const col = productsCol();
        let i;
        for(i=0;i<data.v.length;i+=450){
          const batch = fire.db.batch();
          data.v.slice(i,i+450).forEach(function(p){ if(p&&p.id) batch.set(col.doc(p.id), p); });
          await batch.commit();
        }
        try{ await ref.delete(); }catch(e){ console.error('FB migrate legacy removed', e); }
        _productsComplete=true;
        recomputeProductsMeta();
        persistProductsMeta();
        _updateCacheSync();
        saveCache();
        startMetaListener();
        clearProductsError();
        mem['_loading']=false;
        return;
      }
    }catch(e){ console.error('FB load products legacy', e); }
    // Nunca exibir produtos de exemplo (DEFAULT_PRODUCTS) no catalogo.
    // Se o Firestore nao respondeu, fica vazio + indicador de erro p/ retry.
    if(!(Array.isArray(mem['products'])&&mem['products'].length)){
      mem['products'] = defaultFor('products');
    }
    mem['_loadError']='products';
    mem['_loading']=false;
  }

  // Busca o primeiro lote alfabetico em paralelo com _fetchTopViewed.
  // Retorna { list, startAfterDoc, byName } sem escrever em mem['products'].
  async function _fetchFirstAlphaBatch(gen){
    if(!fire.db) return { list: [], startAfterDoc: null, byName: true };
    const col = _catalogReadCol();
    try{
      var first = await _withRetry(function(){return col.orderBy('name').limit(PRODUCTS_FIRST_BATCH).get();}, 'primeiros produtos');
      var byName = true;
      if(first.empty){
        first = await _withRetry(function(){return col.orderBy(firebase.firestore.FieldPath.documentId()).limit(PRODUCTS_FIRST_BATCH).get();}, 'primeiros produtos');
        byName = false;
      }
      if(_productsLoadGen!==gen) return { list: [], startAfterDoc: null, byName: true };
      const list = first.docs.map(function(d){return d.data()}).filter(function(p){return p&&p.id});
      const startAfterDoc = first.empty ? null : first.docs[first.docs.length-1];
      return { list, startAfterDoc, byName };
    }catch(e){
      console.error('FB fetch first alpha batch', e);
      return { list: [], startAfterDoc: null, byName: true };
    }
  }

  // Memoizacao das consultas de semente por geracao: quando a carga ja disparou
  // a vitrine em paralelo com a FASE 1 (loadCritical), o startCatalog reaproveita
  // a MESMA promessa em vez de repetir as consultas - cada repeticao custaria
  // megabytes na conexao lenta do visitante.
  let _seedTopViewedJob=null;
  let _seedAlphaBatchJob=null;
  function _topViewedSeed(gen){
    if(!(_seedTopViewedJob&&_seedTopViewedJob.gen===gen)){
      let p;
      try{ p=_fetchTopViewed(gen); }catch(e){ p=Promise.resolve(false); }
      _seedTopViewedJob={gen:gen,promise:p};
    }
    return _seedTopViewedJob.promise;
  }
  function _alphaBatchSeed(gen){
    if(!(_seedAlphaBatchJob&&_seedAlphaBatchJob.gen===gen)){
      let p;
      try{ p=_fetchFirstAlphaBatch(gen); }catch(e){ p=Promise.resolve({list:[],startAfterDoc:null,byName:true}); }
      _seedAlphaBatchJob={gen:gen,promise:p};
    }
    return _seedAlphaBatchJob.promise;
  }

  // Marco de reset do ranking "mais visualizados". O valor fica na RAIZ do
  // documento products_meta (fora do mapa "v") para nao ser sobrescrito pelo
  // recalculo dos contadores do catalogo. Nenhum produto ou evento e apagado:
  // as visualizacoes anteriores ao marco apenas deixam de ser consideradas.
  function _viewsResetAtMs(){ return _tsMs(mem['views_reset_at']); }
  function _resetTopViewedState(){
    _topViewed=[];
    _topViewedReady=false;
    _topViewedFromViews=false;
    _topViewedGen++;
    _seedTopViewedJob=null;
    _seedAlphaBatchJob=null;
    _catalogSeedMode=null;
  }
  function _applyViewsResetAt(value, notify){
    var next=_tsMs(value);
    var prev=_viewsResetAtMs();
    mem['views_reset_at']=next;
    if(next===prev) return false;
    _resetTopViewedState();
    if(typeof invalidateViewCountsCache==='function') invalidateViewCountsCache();
    try{ saveCache(); }catch(e){}
    if(notify){
      try{
        // Nao redesenhar a pagina de produto: render() ali registra uma nova
        // visualizacao e o simples recebimento do marco inflaria a contagem.
        if(State.view==='catalog'||State.view==='admin'){
          if(typeof notifyProductsGrew==='function') notifyProductsGrew();
        }
      }catch(e){}
    }
    return true;
  }

  // FASE 3 (disparada de imediato na abertura, sem esperar popup/destaques/
  // categorias/meta): consulta separada dos mais visualizados (seed instantaneo)
  // + paginacao do restante. Idempotente por geracao.
  async function startCatalog(){
    if(!fire.db) return;
    const gen = _productsLoadGen;
    if(_catalogRunningGen===gen) return;
    _catalogRunningGen=gen;
    _productsComplete=false;

    // Caminho rapido primeiro: cache local + revisao. Se nada mudou no banco,
    // o catalogo inteiro vem do cache (zero download de produtos). Se mudou,
    // baixa apenas o delta. So cai na carga completa (lotes) quando nao ha
    // cache valido ou a sincronizacao incremental nao e possivel.
    if(await _tryCachedCatalog(gen)) return;
    if(_productsLoadGen!==gen) return;

    const [topViewedResult, alphaBatchResult] = await Promise.all([
      _topViewedSeed(gen),
      _alphaBatchSeed(gen)
    ]);

    if(_productsLoadGen!==gen) return;

    // Decide qual seed usar: prioridade para 'views' (ja tratado dentro de _fetchTopViewed),
    // senao usa o lote alfabetico se _fetchTopViewed nao semeou nada.
    const hasTopViewedSeed = _topViewed && _topViewed.length > 0;
    if(!hasTopViewedSeed && alphaBatchResult.list.length > 0){
      mem['products'] = alphaBatchResult.list.slice();
      _markProductsChanged(-1);
      resetProductsBaseline();
      _catalogSeedMode = 'name';
      clearProductsError();
      mem['_loading'] = false;
      saveCache();
      try{ if(typeof notifyProductsGrew==='function') notifyProductsGrew(); }catch(e){}
    }

    await _loadCatalog(gen, alphaBatchResult);
  }

  // Caminho independente (admin/retry): destaques + catalogo completo.
  async function loadProducts(){
    if(!fire.db){ mem['products']=defaultFor('products'); return; }
    const gen = ++_productsLoadGen;
    _productsComplete=false;
    await _fetchFeaturedProducts(gen);
    if(_productsLoadGen!==gen) return;
    await _loadCatalog(gen);
  }

  // Avisa o banco que o catalogo mudou: incrementa a revisao e marca o
  // horario (relogio do servidor). Os clientes usam isso para baixar so o
  // delta. writtenIds/deletedIds alimentam a lista de tombstones (produto
  // excluido sai dos caches; produto recriado sai da lista).
  function _touchMetaRevision(writtenIds, deletedIds){
    try{
      if(!fire.db) return Promise.resolve();
      const ref=fire.db.collection('agrovel_data').doc('products_meta');
      const FV=firebase.firestore.FieldValue;
      const jobs=[];
      const upd={rev:FV.increment(1),updatedAt:FV.serverTimestamp()};
      if(Array.isArray(deletedIds)&&deletedIds.length) upd['deleted']=FV.arrayUnion.apply(FV,deletedIds);
      jobs.push(ref.set(upd,{merge:true}));
      if(Array.isArray(writtenIds)&&writtenIds.length){
        jobs.push(ref.set({deleted:FV.arrayRemove.apply(FV,writtenIds)},{merge:true}));
      }
      return Promise.all(jobs).catch(function(err){ console.error('FB write products_meta rev', err); });
    }catch(e){ console.error('FB write products_meta rev', e); return Promise.resolve(); }
  }

  // --- Indice leve (products_index) ---
  // Documento enxuto por produto para a grade/busca: sem fotos extras,
  // sem ficha tecnica. O documento completo fica na colecao 'products'.
  function _idxWritesEnabled(){ return !!mem['_idxComplete']; }
  function _buildIndexDoc(p){
    var idx=Object.assign({},p||{});
    delete idx._idx;
    delete idx.techInfo;
    // Fotos base64 NUNCA entram no indice: cada foto carrega ~35 KB e faria o
    // documento "leve" pesar o mesmo que o completo. O card usa a miniatura
    // (thumbs[0], URL do Storage); produtos ainda sem miniatura ficam marcados
    // com _legacyMedia e sao migrados em segundo plano pelo painel admin.
    if(Array.isArray(idx.images)&&idx.images.length){
      var firstImg=String(idx.images[0]||'');
      if(firstImg.indexOf('data:')===0){
        idx._legacyMedia=1;
        delete idx.images;
      }else{
        idx.images=idx.images.slice(0,1);
      }
    }
    if(Array.isArray(idx.focalPoints)) idx.focalPoints=idx.focalPoints.slice(0,1);
    if(Array.isArray(idx.thumbs)) idx.thumbs=idx.thumbs.slice(0,1);
    idx._idx=1;
    return idx;
  }

  // Produto vindo do indice leve (grade): baixa o documento completo e mescla,
  // para que salvar um campo (ex.: estoque) nao apague descricao, fotos extras
  // ou ficha tecnica. Retorna null quando nao foi possivel ler o doc completo
  // (o produto fica pendente para o proximo salvamento, sem risco de perda).
  async function _fullProductForWrite(id,p){
    if(!p||!p._idx){
      var o=Object.assign({},p||{});
      delete o._idx;
      o.id=id;
      return o;
    }
    try{
      const snap=await productsCol().doc(id).get();
      if(!snap.exists) return null;
      const base=snap.data()||{};
      var out=Object.assign({},base,{id:id});
      Object.keys(p).forEach(function(k){
        if(k==='images'||k==='focalPoints'||k==='thumbs'||k==='techInfo'||k==='_idx') return;
        out[k]=p[k];
      });
      return out;
    }catch(e){ return null; }
  }

  // Backfill do indice leve: roda apenas no painel admin, quando o catalogo
  // completo esta em memoria (docs completos) e o indice ainda nao existe.
  // Depois disso, visitantes baixam somente os documentos leves.
  let _backfillTried=false;
  let _backfillRunning=false;
  let _backfillLastAttempt=0;
  async function _maybeBackfillIndex(){
    try{
      if(_backfillTried||_backfillRunning) return false;
      if(!fire.db) return false;
      if(mem['_idxComplete']||_productsDirty) return false;
      if(!_productsComplete) return false;
      var list=Array.isArray(mem['products'])?mem['products']:[];
      if(!list.length) return false;
      for(var i=0;i<list.length;i++){ if(list[i]&&list[i]._idx) return false; }
      var col=indexCol();
      if(!col) return false;
      // Uma tentativa por hora/sessao. O carimbo definitivo so e gravado APOS o
      // sucesso: antes, uma falha de rede/permissao bloqueava novas tentativas
      // por 24 h e o indice podia ficar incompleto para sempre.
      if(Date.now()-_backfillLastAttempt<60*60*1000) return false;
      _backfillLastAttempt=Date.now();
      _backfillRunning=true;
      console.info('Agrovel: criando indice leve do catalogo ('+list.length+' produtos) em segundo plano...');
      const FV=firebase.firestore.FieldValue;
      for(var j=0;j<list.length;j+=450){
        const batch=fire.db.batch();
        list.slice(j,j+450).forEach(function(p){
          if(p&&p.id) batch.set(col.doc(p.id), Object.assign({},_buildIndexDoc(p),{updatedAt:FV.serverTimestamp()}));
        });
        await batch.commit();
      }
      mem['_idxComplete']=true;
      if(mem['products_meta']) mem['products_meta'].idxTotal=list.length;
      try{ await fire.db.collection('agrovel_data').doc('products_meta').set({'v.idxTotal':list.length},{merge:true}); }catch(e){}
      try{ localStorage.setItem('agrovel_idx_backfill',String(Date.now())); }catch(e){}
      saveCache();
      _backfillTried=true;
      console.info('Agrovel: indice leve pronto ('+list.length+' produtos).');
      return true;
    }catch(e){
      console.error('FB backfill index',e);
      return false;
    }finally{
      _backfillRunning=false;
    }
  }

  // --- Backfill de miniaturas (produtos antigos) ---
  // Produtos cadastrados antes das miniaturas nao tem "thumbs": a grade
  // baixaria a foto grande de cada card. Este servico roda apenas no painel
  // admin, em segundo plano e sem travar a interface: baixa a foto original
  // UMA vez, gera a versao leve (480px WebP), envia ao Storage e grava a URL
  // no produto completo e no indice leve. Da proxima visita em diante a grade
  // usa a imagem pequena; a foto grande so entra no detalhe (sob demanda).
  // Cada produto e tentado uma vez por sessao; falhas ficam marcadas por 15
  // dias para nao gastar banda repetindo imagens quebradas/antigas.
  const THUMB_MAX_PX=480;
  const THUMB_FAIL_KEY='agrovel_thumb_fails';
  const THUMB_FAIL_RETRY_MS=15*24*60*60*1000;
  let _thumbsBackfillRunning=false;
  let _thumbsBackfillLogged=false;
  const _thumbsTried={};
  let _thumbRevIds=[];

  function _thumbFailsLoad(){
    try{
      var o=JSON.parse(localStorage.getItem(THUMB_FAIL_KEY)||'{}');
      return (o&&typeof o==='object')?o:{};
    }catch(e){ return {}; }
  }
  function _thumbFailsSave(fails){
    try{
      var keys=Object.keys(fails);
      if(keys.length>3000){
        keys.sort(function(a,b){ return fails[a]-fails[b]; });
        for(var i=0;i<keys.length-3000;i++) delete fails[keys[i]];
      }
      localStorage.setItem(THUMB_FAIL_KEY,JSON.stringify(fails));
    }catch(e){}
  }
  function _thumbFailMark(fails,id){ fails[id]=Date.now(); _thumbFailsSave(fails); }
  function _thumbFailDrop(fails,id){ if(fails[id]){ delete fails[id]; _thumbFailsSave(fails); } }

  // Carrega a imagem para o canvas. crossOrigin anonimo permite exportar o
  // thumb mesmo vindo do Storage; se o servidor nao cooperar, cai no timeout.
  function _loadImageForThumb(src){
    return new Promise(function(resolve){
      var img=new Image();
      var done=false;
      function fin(v){ if(done) return; done=true; resolve(v); }
      var to=setTimeout(function(){ fin(null); },20000);
      img.onload=function(){ clearTimeout(to); fin(img); };
      img.onerror=function(){ clearTimeout(to); fin(null); };
      try{ img.crossOrigin='anonymous'; }catch(e){}
      img.src=src;
    });
  }

  function _makeImageDataURL(img,maxPx,quality){
    try{
      var w=img.naturalWidth||img.width, h=img.naturalHeight||img.height;
      if(!w||!h) return '';
      if(w>maxPx||h>maxPx){
        var r=Math.min(maxPx/w,maxPx/h);
        w=Math.max(1,Math.round(w*r)); h=Math.max(1,Math.round(h*r));
      }
      var canvas=document.createElement('canvas');
      canvas.width=w; canvas.height=h;
      var ctx=canvas.getContext('2d');
      ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,w,h);
      ctx.drawImage(img,0,0,w,h);
      var webp=canvas.toDataURL('image/webp',quality);
      if(webp.indexOf('data:image/webp')===0) return webp;
      return canvas.toDataURL('image/jpeg',quality);
    }catch(e){ return ''; }
  }

  function _makeThumbDataURL(img){
    return _makeImageDataURL(img,THUMB_MAX_PX,0.75);
  }

  // --- Migracao das fotos antigas: base64 no Firestore -> URLs do Storage ---
  // Produtos antigos guardam as fotos em base64 DENTRO do documento (1-3 fotos
  // de ~35 KB): cada produto chega a 100-200 KB e o catalogo inteiro passa de
  // 100 MB - e isso que faz a PRIMEIRA TELA demorar para abrir em conexao lenta.
  // Este servico (somente equipe, em segundo plano) envia cada foto ao Storage,
  // gera a miniatura leve do card e regrava o produto com URLs: o documento cai
  // para ~1 KB. Idempotente e retomavel: produto migrado deixa de ser candidato;
  // falhas ficam marcadas por 15 dias antes de nova tentativa.
  function _isStoredMediaURL(u){
    return String(u||'').indexOf('http')===0;
  }

  function _mediaNeedsMigration(p){
    if(!p||!p.id) return false;
    if(p._legacyMedia) return true;
    var imgs=Array.isArray(p.images)?p.images:[];
    if(!imgs.length) return false;
    var hasData=false, hasIdb=false, i, s;
    for(i=0;i<imgs.length;i++){
      s=String(imgs[i]||'');
      if(s.indexOf('data:')===0) hasData=true;
      else if(s.indexOf('idb:')===0) hasIdb=true;
    }
    // Fotos presas no aparelho (idb:) sao tratadas pelo reparo proprio que ja
    // existe (repairProductsMedia); a migracao so age em base64 de verdade.
    if(hasIdb) return false;
    if(hasData) return true;
    if(!(p.thumbs&&p.thumbs[0])) return true;
    return false;
  }

  // Produto da lista (indice leve) -> documento completo, somente quando a
  // lista em memoria nao tem as fotos (ex.: sessao do admin lendo o indice).
  async function _fullDocForMigration(p){
    if(Array.isArray(p.images)&&p.images.length&&!p._legacyMedia) return p;
    try{
      const snap=await productsCol().doc(p.id).get();
      if(!snap.exists) return null;
      const full=snap.data()||{};
      full.id=p.id;
      return full;
    }catch(e){ return null; }
  }

  // Sobe as fotos base64 do produto e devolve {images,thumbs} ja com URLs.
  // null = falhou (nada e gravado; o produto continua candidato para depois).
  // Com thumbOnly=true (Firebase Storage indisponivel no momento), devolve
  // {images:null,thumbs:[miniatura inline pequena]}: a vitrine continua com
  // foto nos cards sem tocar nas fotos base64 do documento — a migracao
  // completa roda sozinha quando o Storage voltar.
  async function _migrateProductMedia(p,thumbOnly){
    const srcs=Array.isArray(p.images)?p.images.slice():[];
    if(!srcs.length) return null;
    let thumb=(p.thumbs&&p.thumbs[0])?String(p.thumbs[0]):'';
    if(thumbOnly){
      if(!thumb){
        const first=String(srcs.find(function(s){return String(s||'').length>0})||'');
        if(first.indexOf('http')===0){
          // URL que pode falhar no canvas (CORS): serve de miniatura mesmo assim.
          thumb=first;
        }else if(first){
          const img=await _loadImageForThumb(first);
          if(img){
            const small=_makeImageDataURL(img,160,0.6);
            if(small) thumb=small;
          }
        }
      }
      if(!thumb) return null;
      return {images:null,thumbs:[thumb],storageOff:true};
    }
    const out=[];
    for(let i=0;i<srcs.length;i++){
      const src=String(srcs[i]||'');
      if(!src) continue;
      if(src.indexOf('data:')!==0&&src.indexOf('idb:')!==0){ out.push(src); continue; }
      const img=await _loadImageForThumb(src);
      if(!img){
        // URL que o canvas nao conseguiu ler (CORS): usa a propria URL como
        // imagem do card em vez de deixar o produto sem foto.
        if(src.indexOf('http')===0){ out.push(src); continue; }
        return null;
      }
      if(i===0&&!_isStoredMediaURL(thumb)){
        const tData=_makeThumbDataURL(img);
        if(tData){
          const tUrl=await uploadProductImage(tData,p.id);
          if(_isStoredMediaURL(tUrl)) thumb=String(tUrl);
          else if(String(tUrl).indexOf('data:')===0){
            // Storage recusou ate a miniatura: nao insiste na foto grande.
            const small=_makeImageDataURL(img,160,0.6);
            return {images:null,thumbs:[small||String(tUrl)],storageOff:true};
          }
        }
      }
      const fullData=_makeImageDataURL(img,900,0.8);
      if(!fullData) return null;
      const url=await uploadProductImage(fullData,p.id);
      if(!_isStoredMediaURL(url)){
        if(String(url).indexOf('data:')===0){
          // Storage fora do ar: mantem as fotos do documento como estao e
          // garante ao menos uma miniatura inline para o card nao ficar vazio.
          const small=_makeImageDataURL(img,160,0.6);
          const t2=thumb||small||'';
          if(!t2) return null;
          return {images:null,thumbs:[String(t2)],storageOff:true};
        }
        return null;
      }
      out.push(String(url));
    }
    if(!out.length) return null;
    if(!thumb&&_isStoredMediaURL(out[0])) thumb=String(out[0]);
    if(!out.some(function(s){return _isStoredMediaURL(s)})) return null;
    return {images:out,thumbs:thumb?[thumb]:[]};
  }

  // Grava as fotos migradas nos dois lugares (produto completo + indice leve,
  // quando existir), atualiza a copia em memoria/baseline e acumula os ids para
  // o aviso em lotes: _touchMetaRevision incrementa a revisao, o que faz os
  // caches dos visitantes baixarem apenas esses produtos no proximo acesso.
  // Com images=null (modo sem Storage) mexe SO nas miniaturas: as fotos do
  // documento ficam intactas.
  async function _applyProductMedia(id,images,thumbs){
    const FV=firebase.firestore.FieldValue;
    const thumb=(thumbs&&thumbs.length)?thumbs.slice(0,1):null;
    const hasImgs=!!(images&&images.length);
    const upd={updatedAt:FV.serverTimestamp()};
    if(hasImgs) upd.images=images;
    if(thumb) upd.thumbs=thumb;
    const batch=fire.db.batch();
    batch.set(productsCol().doc(id),upd,{merge:true});
    if(_idxWritesEnabled()){
      const idxUpd={updatedAt:FV.serverTimestamp()};
      if(thumb) idxUpd.thumbs=thumb;
      // Leva a foto principal (URL curta) ao indice e remove a marca de midia
      // antiga. Sem imagens novas (Storage fora do ar), a marca fica para a
      // migracao completa depois.
      if(hasImgs&&images[0]&&_isStoredMediaURL(images[0])){
        idxUpd.images=[images[0]];
        idxUpd._legacyMedia=FV.delete();
      }
      batch.set(indexCol().doc(id),idxUpd,{merge:true});
    }
    await batch.commit();
    const list=Array.isArray(mem['products'])?mem['products']:[];
    for(let i=0;i<list.length;i++){
      if(list[i]&&list[i].id===id){
        if(hasImgs) list[i].images=images;
        if(thumb) list[i].thumbs=thumb;
        if(hasImgs) delete list[i]._legacyMedia;
        _productsBaseline[id]=JSON.stringify(list[i]);
        _markProductsChanged(i,i+1);
        break;
      }
    }
    _thumbRevIds.push(id);
    if(_thumbRevIds.length>=50){
      const ids=_thumbRevIds; _thumbRevIds=[];
      _touchMetaRevision(ids,null);
    }
  }

  async function _maybeBackfillThumbs(){
    if(_thumbsBackfillRunning) return false;
    if(!fire.db) return false;
    // Somente equipe (admin/vendedor): visitantes nunca migram fotos.
    let role='';
    try{
      const u=DB.currentUser();
      role=(u&&u.role)||'';
    }catch(e){}
    if(role!=='admin'&&role!=='seller') return false;
    const fails=_thumbFailsLoad();
    const list=Array.isArray(mem['products'])?mem['products']:[];
    const cands=[];
    for(let i=0;i<list.length;i++){
      const p=list[i];
      if(!_mediaNeedsMigration(p)) continue;
      if(_thumbsTried[p.id]) continue;
      const f=fails[p.id];
      if(f&&(Date.now()-Number(f))<THUMB_FAIL_RETRY_MS) continue;
      cands.push(p);
    }
    if(!cands.length) return false;
    _thumbsBackfillRunning=true;
    try{
      if(!_thumbsBackfillLogged){
        _thumbsBackfillLogged=true;
        console.info('Agrovel: migrando fotos de '+cands.length+' produto(s) para o Storage em segundo plano (deixa a primeira tela quase instantanea)...');
      }
      let ok=0, fail=0, streak=0, storageOff=false;
      for(let j=0;j<cands.length;j++){
        const p=cands[j];
        _thumbsTried[p.id]=1;
        // Storage fora do ar: quem ja tem miniatura inline fica como esta ate
        // o Storage voltar (nao fica regerando/regravando a mesma miniatura).
        if(storageOff&&p.thumbs&&p.thumbs[0]) continue;
        try{
          const full=await _fullDocForMigration(p);
          const res=full?await _migrateProductMedia(full,storageOff):null;
          if(res&&res.storageOff&&!storageOff){
            storageOff=true;
            console.info('Agrovel: Firebase Storage indisponivel no momento; gerando miniaturas leves nos cards e deixando a migracao completa de fotos para quando o Storage voltar.');
          }
          if(!res){
            fail++; streak++; _thumbFailMark(fails,p.id);
            if(streak>=20){ console.warn('Agrovel: muitas fotos inacessiveis/falhas; pausando a migracao nesta sessao.'); break; }
            continue;
          }
          streak=0;
          await _applyProductMedia(p.id,res.images,res.thumbs);
          _thumbFailDrop(fails,p.id);
          ok++;
          if(ok%25===0) console.info('Agrovel: '+ok+' produto(s) preparados nesta rodada...');
        }catch(e){
          fail++;
          console.error('Agrovel migrar fotos '+p.id,e);
        }
        // Pausa curta entre produtos: mantem o admin fluido e nao satura a rede.
        await new Promise(function(res){ setTimeout(res,120); });
      }
      if(_thumbRevIds.length){ _touchMetaRevision(_thumbRevIds,null); _thumbRevIds=[]; }
      console.info('Agrovel: migracao de fotos desta rodada: '+ok+' concluidos, '+fail+' falhas.');
      return true;
    }finally{
      _thumbsBackfillRunning=false;
    }
  }

  async function flushProducts(){
    if(agrovelWritesDisabled()){ _productsDirty=false; return; }
    timers['products']=null;
    _productsDirty=false;
    if(!fire.db) return;
    try{
      const col = productsCol();
      const FV=firebase.firestore.FieldValue;
      const val = Array.isArray(mem['products']) ? mem['products'] : [];
      const writes = [], deletes = [], seen = {};
      val.forEach(function(p){
        if(!p || !p.id) return;
        seen[p.id]=1;
        const s = JSON.stringify(p);
        if(_productsBaseline[p.id]!==s) writes.push({id:p.id, data:p});
      });
      Object.keys(_productsBaseline).forEach(function(id){ if(!seen[id]) deletes.push(id); });
      const useIndex=_idxWritesEnabled();
      let i;
      if(writes.length){
        // Docs leves (grade): completa a partir do documento integral antes de
        // gravar, preservando os campos que o indice nao carrega.
        let pending=0;
        for(i=0;i<writes.length;i+=50){
          const page=writes.slice(i,i+50);
          const fulls=await Promise.all(page.map(function(w){ return _fullProductForWrite(w.id, w.data); }));
          page.forEach(function(w,j){
            if(fulls[j]) w.data=fulls[j];
            else { w.skip=true; pending++; }
          });
        }
        const toWrite=writes.filter(function(w){ return !w.skip; });
        for(i=0;i<toWrite.length;i+=450){
          const batch = fire.db.batch();
          toWrite.slice(i,i+450).forEach(function(w){
            // updatedAt do servidor em cada produto gravado: e o que permite a
            // sincronizacao incremental dos outros acessos (so o que mudou).
            batch.set(col.doc(w.id), Object.assign({},w.data,{updatedAt:FV.serverTimestamp()}));
            if(useIndex){
              batch.set(indexCol().doc(w.id), Object.assign({},_buildIndexDoc(w.data),{updatedAt:FV.serverTimestamp()}));
            }
          });
          await batch.commit();
        }
        // Baseline sem o updatedAt (a copia local ainda nao tem o valor do
        // servidor); o proximo delta/merge reconcilia. Os produtos gravados
        // agora estao completos em memoria (sem o marcador do indice).
        toWrite.forEach(function(w){
          _productsBaseline[w.id]=JSON.stringify(w.data);
          if(Array.isArray(mem['products'])){
            for(var m=0;m<mem['products'].length;m++){
              if(mem['products'][m]&&mem['products'][m].id===w.id){ mem['products'][m]=w.data; break; }
            }
          }
        });
        if(pending){
          // Nao perdeu nada: o que nao pode ser completado fica sujo para a
          // proxima rodada de salvamento.
          _productsDirty=true;
          if(timers['products']) clearTimeout(timers['products']);
          timers['products']=setTimeout(function(){ flushProducts(); },5000);
        }
      }
      if(deletes.length){
        for(i=0;i<deletes.length;i+=450){
          const batch = fire.db.batch();
          deletes.slice(i,i+450).forEach(function(id){
            batch.delete(col.doc(id));
            if(useIndex) batch.delete(indexCol().doc(id));
          });
          await batch.commit();
        }
        deletes.forEach(function(id){ delete _productsBaseline[id]; });
      }
      if(writes.length||deletes.length){
        _touchMetaRevision(writes.filter(function(w){return !w.skip}).map(function(w){return w.id}), deletes);
      }
      _productsComplete=true;
      persistProductsMeta();
      saveCache();
      startMetaListener();
    }catch(err){
      console.error('FB write products', err);
      _productsDirty = true;
      setTimeout(function(){showToast('Erro ao salvar "products" no Firebase. Verifique sua conexao.','error')},10);
    }
  }

  function markProductsDirty(){
    if(!fire.db) return;
    _productsDirty = true;
    if(timers['products']) clearTimeout(timers['products']);
    timers['products'] = setTimeout(function(){flushProducts()},500);
  }

  function persist(key){
    if(!fire.db) return;
    pending[key]=mem[key];
    if(timers[key]) clearTimeout(timers[key]);
    timers[key]=setTimeout(function(){flushKey(key)},500);
  }

  function flushAll(){
    COLL.forEach(function(k){ if(k in pending) flushKey(k); });
    if(_productsDirty) flushProducts();
  }
  try{ window.addEventListener('beforeunload', flushAll); }catch(e){}
  // Garante o catalogo no IndexedDB e o cache local mesmo se o usuario fechar a
  // aba antes do throttle/debounce disparar.
  try{ window.addEventListener('pagehide', function(){
    try{ if(_cacheSavePending){ _cacheSavePending=false; _writeLocalCache(); } }catch(e){}
    _saveIdbCatalog(true);
  }); }catch(e){}

  return {
    fire: fire,
    mem: mem,
    _setFire:function(db){ fire.db=db; },
    _loadAll: loadAll,
    _loadCritical: function(onPromoReady,onStageReady){ return loadCritical(onPromoReady,onStageReady); },
    _loadBackground: function(){ return loadBackground(); },
    _ensureData: function(keys){ return ensureData(keys); },
    _ensureNews: function(){ return ensureNews(); },
    dataLoaded: function(key){ return _dataStatus[key]==='ok'; },
    dataFailed: function(key){ return _dataStatus[key]==='error'; },
    _startCatalog: function(){ return startCatalog(); },
    addProductView: function(id){ return _addProductView(id); },
    _loadProduct: function(id){ return loadProduct(id); },
    _loadCache: function(onPartial){ return loadCache(onPartial); },
    _startMetaListener: function(){ startMetaListener(); return true; },
    _flushAll: flushAll,
    _maybeBackfillIndex: function(){ return _maybeBackfillIndex(); },
    _maybeBackfillThumbs: function(){ return _maybeBackfillThumbs().catch(function(e){ console.error('Agrovel backfill thumbs',e); return false; }); },
    productsVersion: function(){ return _productsVersion; },
    _clearEventsMemo:function(){
      if(timers['events']) clearTimeout(timers['events']);
      delete pending['events'];
      mem['events']=[];
      Object.keys(_eventsBaseline).forEach(function(k){delete _eventsBaseline[k]});
      if(typeof invalidateViewCountsCache==='function') invalidateViewCountsCache();
      return true;
    },

    g(key){ if(key in mem) return mem[key]; return defaultFor(key); },
    s(key,val){ mem[key]=val; persist(key); return true; },

    products(){return this.g('products')||[]},
    // Buffer proprio com os produtos em destaque (busca dedicada). Exibido no
    // carrossel sem precisar que o catalogo esteja completo.
    featuredProducts(){ return _featuredProducts; },
    // Buffer com a vitrine inicial de mais visualizados (consulta dedicada).
    topViewedProducts(){ return _topViewed; },
    topViewedFromViews(){ return !!_topViewedFromViews; },
    catalogSeedMode(){ return _catalogSeedMode; },
    viewsResetAt(){ return _viewsResetAtMs(); },
    _setViewsResetAt:function(ts){ _applyViewsResetAt(ts, true); return _viewsResetAtMs(); },
    productsMeta(){
      const m=mem['products_meta'];
      if(m&&typeof m.total==='number') return m;
      return recomputeProductsMeta();
    },
    productsComplete(){ return !!_productsComplete; },
    productLoadError(id){ return !!_productLoadErrors[String(id||'')]; },
    setProducts(v){ mem['products']=v; _markProductsChanged(-1); markProductsDirty(); return true; },
    orders(){return this.g('orders')||[]},
    setOrders(v){ mem['orders']=v; persist('orders'); return true; },
    customers(){return this.g('customers')||[]},
    setCustomers(v){ mem['customers']=v; persist('customers'); return true; },
    users(){return this.g('users')||[]},
    setUsers(v){ mem['users']=v; persist('users'); return true; },
    cart(){return this.g('cart')||[]},
    setCart(v){ mem['cart']=v; persist('cart'); return true; },
    currentUser(){
      try{
        var raw=localStorage.getItem('agrovel_currentUser');
        if(raw) return JSON.parse(raw);
      }catch(e){}
      return mem['currentUser']||null;
    },
    setCurrentUser(v){
      mem['currentUser']=v;
      try{
        if(v) localStorage.setItem('agrovel_currentUser', JSON.stringify(v));
        else localStorage.removeItem('agrovel_currentUser');
      }catch(e){}
      return true;
    },
    filters(){
      // Padrao do catalogo: MAIS VISUALIZADOS (a consulta inicial separada).
      var def={category:'',species:'',brand:'',search:'',sort:'views'};
      try{
        var raw=localStorage.getItem('agrovel_filters');
        if(raw){
          var f=Object.assign({},def,JSON.parse(raw));
          // Migracao unica: o padrao passou a ser a lista de mais visualizados,
          // carregada por uma consulta propria e exibida de imediato.
          if(localStorage.getItem('agrovel_sort_migrated2')!=='1'){
            f.sort='views';
            try{ localStorage.setItem('agrovel_filters', JSON.stringify(f)); }catch(e){}
            localStorage.setItem('agrovel_sort_migrated2','1');
            try{ localStorage.setItem('agrovel_sort_migrated','1'); }catch(e){}
          }
          return f;
        }
      }catch(e){}
      return def;
    },
    setFilters(v){
      try{ localStorage.setItem('agrovel_filters', JSON.stringify(v||{category:'',species:'',brand:'',search:'',sort:'views'})); }catch(e){}
      return true;
    },
    promos(){return this.g('promos')||[]},
    setPromos(v){ mem['promos']=v; persist('promos'); return true; },
    highlights(){return this.g('highlights')||[]},
    setHighlights(v){ mem['highlights']=v; persist('highlights'); return true; },
    events(){return this.g('events')||[]},
    setEvents(v){ mem['events']=v; persist('events'); return true; },
    news(){return this.g('news')||[]},
    setNews(v){ mem['news']=v; persist('news'); return true; },
    testimonials(){return this.g('testimonials')||[]},
    setTestimonials(v){ mem['testimonials']=v; persist('testimonials'); return true; },
    categories(){return this.g('categories')},
    setCategories(v){ mem['categories']=v; persist('categories'); return true; },
    _markLoadError:function(v){ mem['_loadError']=v||true; return true; },
    _clearLoadError:function(){ mem['_loadError']=false; return true; },
    loadError:function(){ return mem['_loadError']?true:false; },
    isLoading:function(){ return mem['_loading']?true:false; },
    setLoading:function(v){ mem['_loading']=!!v; return true; },
    productsReady:function(){ return !!_productsComplete; },
    newsReady:function(){ return mem['_newsReady']?true:false; },
  };
})();

// ============================================================
// ANALYTICS - Rastreamento de interacoes (views, buscas, consultas)
// ============================================================
// Eventos: page_view | product_view | search | filter | whatsapp | contact | promo_view
// Analytics parte de zero: nenhum dado ficticio e gerado.
// O dashboard e alimentado apenas por eventos reais (trackEvent)
// disparados pela navegacao do publico no proprio site.
var DEFAULT_EVENTS=[];

// Usado apenas pelos testes automatizados (Edge headless): impede qualquer
// gravação no Firestore sem alterar o comportamento normal do site.
function agrovelWritesDisabled(){
  try{ return !!window.__AGROVEL_DISABLE_WRITES__; }catch(e){ return false; }
}

function trackEvent(type,data){
  if(agrovelWritesDisabled()) return;
  data=data||{};
  try{
    var ev={id:genId(),type:type,ts:Date.now()};
    for(var k in data){if(data[k]!==undefined&&data[k]!==null&&data[k]!=='')ev[k]=data[k]}
    var stored=DB.g('events');
    var arr=Array.isArray(stored)?stored.slice():[];
    arr.push(ev);
    if(arr.length>4000)arr=arr.slice(-4000);
    DB.s('events',arr);
    if(type==='product_view') invalidateViewCountsCache();
  }catch(e){}
}

function trackSearch(term){
  term=(term||'').trim();
  if(term.length<2)return;
  try{
    var arr=DB.g('events');
    var list=Array.isArray(arr)?arr:[];
    var last=list[list.length-1];
    var now=Date.now();
    if(last&&last.type==='search'&&term.indexOf(last.term||'')===0&&term.length>(last.term||'').length&&now-last.ts<3000){
      last.term=term;
      last.ts=now;
      DB.s('events',list);
    }else{
      trackEvent('search',{term:term});
    }
  }catch(e){}
}

function anBetween(evts,start,end){
  return evts.filter(function(e){return e.ts>=start&&(!end||e.ts<end)});
}
function anCount(evts,type){
  return evts.filter(function(e){return e.type===type}).length;
}
function anPct(part,total){
  if(!total)return'0%';
  return Math.round(part/total*100)+'%';
}
function pctDelta(cur,prev){
  if(prev===undefined||prev===null)return null;
  if(prev===0){if(cur===0)return 0;return 100}
  return Math.round((cur-prev)/prev*100);
}
function anGroupCount(evts,keyFn){
  var m={};
  evts.forEach(function(e){var k=keyFn(e);if(k)m[k]=(m[k]||0)+1});
  return Object.keys(m).map(function(k){return[k,m[k]]}).sort(function(a,b){return b[1]-a[1]});
}
function dailyCounts(evts,startTs,days){
  var out=[];for(var i=0;i<days;i++)out.push(0);
  var base=new Date(startTs);base.setHours(0,0,0,0);
  var baseTs=base.getTime();
  evts.forEach(function(e){
    var d=new Date(e.ts);
    var dayTs=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime();
    var idx=Math.round((dayTs-baseTs)/86400000);
    if(idx>=0&&idx<days)out[idx]++;
  });
  return out;
}

// ============================================================
// STATE
// ============================================================
let State = {
  view:'catalog',
  productId:null,
  adminSection:'dashboard',
  editProductId:null,
  editingCategory:null,
  copilotTab:'desc',
  editingPromo:null,
  editingHighlight:null,
  newsId:null,
  editNewsId:null,
  blogCategory:'',
  blogSearch:'',
  categorySlug:null,
};

// ============================================================
// UTILS
// ============================================================
function fmt(n){return'R$ '+Number(n).toFixed(2).replace('.',',').replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
function genId(){return Date.now().toString(36)+Math.random().toString(36).substr(2,5)}
function showToast(msg,type='success'){
  const t=document.getElementById('toast');
  const colors={success:'bg-green-600',error:'bg-red-600',info:'bg-blue-600',warn:'bg-amber-600'};
  t.innerHTML=('<div class="px-5 py-3 rounded-xl text-white text-sm font-medium shadow-lg '+(colors[type]||colors.success)+' flex items-center gap-2"><i class="fas '+(type==='success'?'fa-check-circle':type==='error'?'fa-exclamation-circle':type==='warn'?'fa-exclamation-triangle':'fa-info-circle')+'"></i>'+msg+'</div>');
  t.style.opacity='1';
  setTimeout(function(){t.style.opacity='0'},3000);
}
function stars(r){return[1,2,3,4,5].map(function(i){return'<i class="fas fa-star '+(i<=Math.round(r)?'text-amber-400':'text-gray-300')+' text-xs"></i>'}).join('')}
function formatDate(d){return new Date(d).toLocaleDateString('pt-BR')}
function statusBadge(s){const c={entregue:'bg-green-100 text-green-700',enviado:'bg-blue-100 text-blue-700',processando:'bg-yellow-100 text-yellow-700',pendente:'bg-orange-100 text-orange-700',cancelado:'bg-red-100 text-red-700'};return'<span class="px-2 py-0.5 rounded-full text-xs font-medium '+(c[s]||'bg-gray-100 text-gray-600')+'">'+(s.charAt(0).toUpperCase()+s.slice(1))+'</span>'}
function isAdmin(){const u=DB.currentUser();return u&&u.role==='admin'}
function isSeller(){const u=DB.currentUser();return u&&(u.role==='seller'||u.role==='admin')}
function isAdmRole(u){return u&&(u.role==='admin'||u.role==='seller')}

function getAllBrands(){
  var meta=DB.productsMeta();
  var fromMeta=meta.brands?Object.keys(meta.brands).sort():[];
  if(fromMeta.length) return fromMeta;
  return[...new Set(DB.products().filter(function(p){return p.brand}).map(function(p){return p.brand}))].sort();
}
function getAllSpecies(){
  var meta=DB.productsMeta();
  var fromMeta=meta.species?Object.keys(meta.species).sort():[];
  if(fromMeta.length) return fromMeta;
  return[...new Set(DB.products().filter(function(p){return p.species}).map(function(p){return p.species}))].sort();
}
function getAllCategories(){
  var meta=DB.productsMeta();
  var fromMeta=meta.cats?Object.keys(meta.cats).sort():[];
  if(fromMeta.length) return fromMeta;
  return getCategories();
}

function iconForCat(c){
  const icons={Racoes:'fa-dog',Medicamentos:'fa-prescription-bottle',Equipamentos:'fa-tractor',Ferramentas:'fa-wrench',Sementes:'fa-seedling',Fertilizantes:'fa-leaf','Pet Shop':'fa-paw','EPIs':'fa-hard-hat'};
  return icons[c]||'fa-box';
}

function renderCategoryNavs(){
  var cats=getAllCategories();
  var hdr=document.getElementById('header-cat-nav');
  if(hdr) hdr.innerHTML='<div class="flex items-center gap-5">'+
    '<a href="'+blogHref()+'" class="hover:text-green-300 transition-colors"><i class="fas fa-newspaper mr-1.5 text-green-400"></i>AGROVEL Informa</a>'+
    '<a href="'+aboutHref()+'" class="hover:text-green-300 transition-colors"><i class="fas fa-info-circle mr-1.5 text-green-400"></i>Sobre</a>'+
  '</div>';
  var ftr=document.getElementById('footer-cat-list');
  if(ftr) ftr.innerHTML=cats.map(function(c){
    return '<li><a href="'+categoryHref(c)+'" class="hover:text-white">'+c+'</a></li>';
  }).join('');
  var mnav=document.getElementById('mobile-cat-nav');
  if(mnav) mnav.innerHTML=
    '<div class="text-xs text-green-500 uppercase tracking-wider px-4 pt-1 pb-1 font-medium">Categorias</div>'+
    cats.map(function(c){
    return '<a href="'+categoryHref(c)+'" class="w-full text-left px-4 py-2 text-sm text-green-300 hover:bg-green-800 rounded-lg transition-colors pl-8 block"><i class="fas '+iconForCat(c)+' mr-2 text-green-500"></i>'+c+'</a>';
  }).join('');
}

function mobileMenuAvailableHeight(menu){
  try{
    var top=menu.getBoundingClientRect().top;
    var vh=(window.visualViewport&&window.visualViewport.height)||window.innerHeight||document.documentElement.clientHeight;
    return Math.max(120,Math.floor(vh-top-8))+'px';
  }catch(e){ return ''; }
}

function closeMobileMenu(){
  var menu=document.getElementById('mobile-menu');
  if(!menu) return;
  menu.classList.remove('open');
  menu.style.maxHeight='';
}

function toggleMobileMenu(){
  var menu=document.getElementById('mobile-menu');
  if(!menu) return;
  if(menu.classList.contains('open')){
    closeMobileMenu();
    return;
  }
  // O menu comeca abaixo da barra superior + campo de busca. Medir a posicao
  // real evita que as ultimas categorias fiquem fora da tela no smartphone.
  var h=mobileMenuAvailableHeight(menu);
  if(h) menu.style.maxHeight=h;
  menu.classList.add('open');
}

// Mantem o menu dentro da tela ao girar o aparelho/abrir o teclado e fecha
// automaticamente se a janela voltar ao tamanho de desktop.
window.addEventListener('resize',function(){
  var menu=document.getElementById('mobile-menu');
  if(!menu) return;
  if(window.innerWidth>=768){ closeMobileMenu(); return; }
  if(menu.classList.contains('open')){
    var h=mobileMenuAvailableHeight(menu);
    if(h) menu.style.maxHeight=h;
  }
});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape') closeMobileMenu();
});

function toggleAdminSidebar(){
  var sidebar=document.querySelector('.admin-sidebar');
  var overlay=document.querySelector('.admin-mobile-overlay');
  if(sidebar) sidebar.classList.toggle('open');
  if(overlay) overlay.classList.toggle('show');
}

function closeAdminSidebar(){
  var sidebar=document.querySelector('.admin-sidebar');
  var overlay=document.querySelector('.admin-mobile-overlay');
  if(sidebar) sidebar.classList.remove('open');
  if(overlay) overlay.classList.remove('show');
}

// ============================================================
// ROUTER
// ============================================================
function navigate(view,params){
  params=params||{};
  closeWhatsAppReport();
  if(view==='catalog') trackEvent('page_view',{view:'catalog'});
  if(view==='blog') trackEvent('page_view',{view:'blog'});
  if(view==='about') trackEvent('page_view',{view:'about'});
  const user=DB.currentUser();
  if(view.startsWith('admin')&&!user){navigate('login');return}
  if(view.startsWith('admin')&&user&&user.role==='guest'){showToast('Sem permissao para esta area','error');return}
  if(view==='admin'&&user&&user.role==='seller'){State.adminSection='products';State.view='admin';appPushState();render();return}
  closeMobileMenu();
  State.view=view;
  Object.assign(State,params);
  // Empurra a rota ANTES de renderizar: render() completa a URL do produto
  // com o slug via replaceState, o que faria o pushState seguinte achar que
  // a rota ja estava aberta e nao criar entrada no historico.
  appPushState();
  render();
  window.scrollTo({top:0,behavior:'smooth'});
}

// ============================================================
// HISTORICO / ROTAS
// Integra a navegacao do site com o historico do navegador usando
// caminhos reais (/produto/id/slug/, /blog/, /categoria/slug/...).
// Links antigos com #hash continuam funcionando e sao convertidos.
// ============================================================
var _appNavDepth=0;

var EMPTY_FILTERS={category:'',species:'',brand:'',search:'',sort:'views'};

function rootRelativePath(){
  var p=location.pathname||'/';
  try{
    if(p.indexOf(SITE_ROOT_PATH)===0) p=p.slice(SITE_ROOT_PATH.length);
  }catch(e){}
  p=p.replace(/^\/+/,'').replace(/index\.html?$/i,'').replace(/\/+$/,'');
  return p;
}

function filtersFromQuery(params){
  var f=Object.assign({},EMPTY_FILTERS);
  var map={q:'search',c:'category',sp:'species',b:'brand',o:'sort'};
  Object.keys(map).forEach(function(k){
    var v=params.get(k);
    if(v!==null&&v!=='') f[map[k]]=v;
  });
  return f;
}

// Compatibilidade com os links antigos (#v=product&p=..., #post=...).
function parseNavHash(){
  var h=(location.hash||'').replace(/^#/,'');
  if(!h) return null;
  if(h.indexOf('post=')===0) return {state:{view:'blog-post',newsId:decodeURIComponent(h.slice(5))},filters:Object.assign({},EMPTY_FILTERS)};
  var p={};
  h.split('&').forEach(function(kv){
    if(!kv) return;
    var i=kv.indexOf('=');
    if(i<0){p[kv]='';return;}
    p[kv.slice(0,i)]=decodeURIComponent(kv.slice(i+1));
  });
  if(!p.v) return null;
  var st={view:p.v};
  if(p.v==='product'&&p.p) st.productId=p.p;
  if(p.v==='admin'&&p.s) st.adminSection=p.s;
  if(p.v==='blog'){
    if(p.bc!==undefined) st.blogCategory=p.bc||'';
    if(p.bs!==undefined) st.blogSearch=p.bs||'';
  }
  if(p.v==='confirmation'&&p.id) st.orderId=p.id;
  return {state:st,filters:{category:p.c||'',species:p.sp||'',brand:p.b||'',search:p.q||'',sort:p.o||'views'},legacy:true};
}

function parseLocation(){
  var raw=rootRelativePath();
  var params=new URLSearchParams(location.search||'');
  if(!raw){
    var legacy=parseNavHash();
    if(legacy) return legacy;
  }
  var seg=raw?raw.split('/'):[];
  var empty=Object.assign({},EMPTY_FILTERS);
  if(!seg.length) return {state:{view:'catalog'},filters:filtersFromQuery(params)};
  var route=seg[0];
  if(route==='produto'&&seg[1]){
    return {state:{view:'product',productId:decodeURIComponent(seg[1])},filters:empty};
  }
  if(route==='categoria'&&seg[1]){
    return {state:{view:'catalog',categorySlug:decodeURIComponent(seg[1])},filters:filtersFromQuery(params)};
  }
  if(route==='blog'){
    if(seg[1]) return {state:{view:'blog-post',newsId:decodeURIComponent(seg[1])},filters:empty};
    return {state:{view:'blog',blogCategory:params.get('categoria')||'',blogSearch:params.get('q')||''},filters:empty};
  }
  if(route==='sobre') return {state:{view:'about'},filters:empty};
  if(route==='carrinho') return {state:{view:'cart'},filters:empty};
  if(route==='checkout') return {state:{view:'checkout'},filters:empty};
  if(route==='login') return {state:{view:'login'},filters:empty};
  if(route==='pedido'){
    return {state:{view:'confirmation',orderId:seg[1]?decodeURIComponent(seg[1]):''},filters:empty};
  }
  if(route==='admin'){
    return {state:{view:'admin',adminSection:seg[1]?decodeURIComponent(seg[1]):'dashboard'},filters:empty};
  }
  return {state:{view:'not-found'},filters:empty,notFound:true};
}

function routeForState(){
  var S=State, f=Object.assign({},EMPTY_FILTERS);
  try{ f=DB.filters()||f; }catch(e){}
  switch(S.view){
    case 'product': return productPath(S.productId);
    case 'blog-post': return newsPath(S.newsId);
    case 'blog': {
      var bq=[];
      if(S.blogCategory) bq.push('categoria='+encodeURIComponent(S.blogCategory));
      if(S.blogSearch) bq.push('q='+encodeURIComponent(S.blogSearch));
      return 'blog/'+(bq.length?'?'+bq.join('&'):'');
    }
    case 'about': return 'sobre/';
    case 'cart': return 'carrinho/';
    case 'checkout': return 'checkout/';
    case 'login': return 'login/';
    case 'confirmation': return S.orderId?('pedido/'+encodeURIComponent(S.orderId)+'/'):'pedido/';
    case 'admin': return 'admin/'+(S.adminSection&&S.adminSection!=='dashboard'?encodeURIComponent(S.adminSection)+'/':'');
    default: {
      if(S.categorySlug&&!f.category) return 'categoria/'+encodeURIComponent(S.categorySlug)+'/';
      if(f.category&&!f.search&&!f.species&&!f.brand) return 'categoria/'+categorySlug(f.category)+'/';
      var q=[];
      if(f.search) q.push('q='+encodeURIComponent(f.search));
      if(f.category) q.push('c='+encodeURIComponent(f.category));
      if(f.species) q.push('sp='+encodeURIComponent(f.species));
      if(f.brand) q.push('b='+encodeURIComponent(f.brand));
      if(f.sort&&f.sort!=='views') q.push('o='+encodeURIComponent(f.sort));
      return q.length?'?'+q.join('&'):'';
    }
  }
}

function buildNavPath(){
  return SITE_ROOT_PATH+routeForState();
}

function applyNavState(parsed,opts){
  opts=opts||{};
  closeWhatsAppReport();
  closeMobileMenu();
  var st=parsed&&parsed.state?parsed.state:null;
  if(st&&st.view){
    if(st.view.indexOf('admin')===0){
      var user=DB.currentUser();
      if(!user){navigate('login');return;}
      if(user.role==='guest'){navigate('catalog');return;}
    }
    State.view=st.view;
    if(st.productId!==undefined) State.productId=st.productId;
    if(st.adminSection!==undefined) State.adminSection=st.adminSection;
    if(st.newsId!==undefined) State.newsId=st.newsId;
    if(st.blogCategory!==undefined) State.blogCategory=st.blogCategory;
    if(st.blogSearch!==undefined) State.blogSearch=st.blogSearch;
    if(st.orderId!==undefined) State.orderId=st.orderId;
    if(st.view==='catalog') State.categorySlug=st.categorySlug||null;
    else State.categorySlug=null;
  }
  if(parsed&&parsed.filters&&st&&st.view==='catalog') DB.setFilters(parsed.filters);

  if(st && st.view === 'product' && st.productId) {
    var cachedProduct = DB.products().find(function(x){return x.id===st.productId});
    if(!cachedProduct && DB.fire.db) {
      var mc = document.getElementById('main-content');
      if(mc) mc.innerHTML = '<div class="max-w-7xl mx-auto px-4 py-24 text-center"><div class="flex flex-col items-center justify-center gap-4"><i class="fas fa-spinner fa-spin text-4xl text-green-500"></i><p class="text-gray-500 font-medium">Carregando produto...</p></div></div>';
      DB._loadProduct(st.productId).then(function(){
        render();
      });
      if(opts.scroll!==false) window.scrollTo({top:0,behavior:'smooth'});
      return;
    }
  }

  render();
  if(opts.scroll!==false) window.scrollTo({top:0,behavior:'smooth'});
}

function appPushState(){
  try{
    var path=buildNavPath();
    if(location.pathname+location.search===path) return;
    _appNavDepth+=1;
    history.pushState({t:'agrovel',d:_appNavDepth}, '', path);
  }catch(e){}
}

// Mantido com o nome antigo porque os filtros do catalogo e do blog
// chamam esta funcao: agora ela atualiza o caminho real (replaceState).
function syncNavHash(){
  try{
    var path=buildNavPath();
    if(location.pathname+location.search!==path) history.replaceState({t:'agrovel',d:_appNavDepth}, '', path);
    if(typeof applySeo==='function') applySeo();
  }catch(e){}
}

function goAppBack(){
  if(_appNavDepth>0) history.back();
  else navigate('catalog');
}

window.addEventListener('popstate',function(){
  if(window.history.state&&window.history.state.t==='agrovel') _appNavDepth=window.history.state.d||0;
  else _appNavDepth=0;
  var parsed=parseLocation();
  if(parsed) applyNavState(parsed);
  else applyNavState({state:{view:'catalog'},filters:Object.assign({},EMPTY_FILTERS)});
});

// Links reais (<a href>) navegam sem recarregar a pagina. Ctrl/Cmd/clique
// do meio continuam abrindo em nova aba; links externos nao sao tocados.
document.addEventListener('click',function(e){
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
  var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;
  if(!a) return;
  if(a.target&&a.target!=='_self') return;
  if(a.hasAttribute('download')) return;
  var href=a.getAttribute('href')||'';
  if(!href||href.charAt(0)==='#'||/^(mailto:|tel:|javascript:)/i.test(href)) return;
  var url;
  try{ url=new URL(a.href,location.href); }catch(err){ return; }
  if(url.origin!==location.origin) return;
  if(url.pathname.indexOf(SITE_ROOT_PATH)!==0) return;
  if(url.pathname===location.pathname&&url.search===location.search&&url.hash) return;
  e.preventDefault();
  try{
    var parsed=parseLocationFromUrl(url);
    if(!parsed){ location.href=url.href; return; }
    if(url.pathname===location.pathname&&url.search===location.search){
      applyNavState(parsed);
      return;
    }
    // Cria a entrada do historico antes de renderizar (render pode completar
    // a URL do produto/post com o slug usando replaceState).
    _appNavDepth+=1;
    history.pushState({t:'agrovel',d:_appNavDepth},'',url.pathname+url.search);
    applyNavState(parsed);
  }catch(err){ location.href=url.href; }
});

function parseLocationFromUrl(url){
  var oldPath=location.pathname, oldSearch=location.search;
  try{
    history.replaceState(history.state,'',url.pathname+url.search);
    var parsed=parseLocation();
    history.replaceState(history.state,'',oldPath+oldSearch);
    return parsed;
  }catch(e){
    try{ history.replaceState(history.state,'',oldPath+oldSearch); }catch(e2){}
    return null;
  }
}

function render(){
  const isAdm=State.view==='admin';
  document.getElementById('public-header').style.display=isAdm?'none':'block';
  document.getElementById('public-footer').style.display=isAdm?'none':'block';
  renderUserMenu();
  renderCartBadge();
  const mc=document.getElementById('main-content');
  switch(State.view){
    case 'catalog':mc.innerHTML=renderCatalog();markCatalogGridSynced();featInit();break;
    case 'product':mc.innerHTML=renderProductDetail(State.productId);break;
    case 'cart':mc.innerHTML=renderCartPage();break;
    case 'checkout':mc.innerHTML=renderCheckout();break;
    case 'confirmation':mc.innerHTML=renderConfirmation(State.orderId);break;
    case 'blog':mc.innerHTML=renderBlog();resolveIdbMedia(mc);break;
    case 'blog-post':mc.innerHTML=renderBlogPost(State.newsId);resolveIdbMedia(mc);break;
    case 'about':mc.innerHTML=renderAbout();setTimeout(function(){initTestimonialsCarousel();},50);break;
    case 'not-found':mc.innerHTML=renderNotFound();break;
    case 'login':mc.innerHTML=renderLogin();break;
    case 'admin':mc.innerHTML=renderAdmin();renderAdminSection();break;
    default:mc.innerHTML=renderCatalog();featInit();
  }
  // Mantem a busca do cabecalho em sincronia com o filtro do catalogo
  // (link direto com #q=, limpar filtros, etc.) sem atrapalhar quem digita.
  if(State.view==='catalog') setGlobalSearchValue(DB.filters().search||'');
  // Produto/post carregado depois da navegacao: completa a URL com o slug.
  try{
    if(State.view==='product'&&State.productId){
      var sp=DB.products().find(function(x){return x&&x.id===State.productId});
      if(sp&&sp.name){
        var spath=buildNavPath();
        if(location.pathname+location.search!==spath) history.replaceState({t:'agrovel',d:_appNavDepth},'',spath);
      }
    }else if(State.view==='blog-post'&&State.newsId){
      var sn=(DB.news()||[]).find(function(x){return x&&x.id===State.newsId});
      if(sn&&sn.title){
        var npath=buildNavPath();
        if(location.pathname+location.search!==npath) history.replaceState({t:'agrovel',d:_appNavDepth},'',npath);
      }
    }
  }catch(e){}
  // SEO por ultimo: a categoria da rota pode ter sido resolvida em
  // renderCatalog() e o produto/post podem ter acabado de carregar.
  try{ applySeo(); }catch(e){}
}

// ============================================================
// SEO: titulo, description, canonical, Open Graph e JSON-LD
// Atualizados a cada render para refletir a rota atual.
// ============================================================
function plainText(html){
  var d=document.createElement('div');
  d.innerHTML=String(html==null?'':html);
  return (d.textContent||d.innerText||'').replace(/\s+/g,' ').trim();
}
function truncateText(s,n){
  s=String(s==null?'':s).replace(/\s+/g,' ').trim();
  if(s.length<=n) return s;
  var cut=s.slice(0,n);
  var sp=cut.lastIndexOf(' ');
  return (sp>n*0.6?cut.slice(0,sp):cut).replace(/[.,;:!?-]+$/,'')+'...';
}
function ensureHeadTag(selector,tag,attrs){
  var el=document.head.querySelector(selector);
  if(!el){
    el=document.createElement(tag);
    document.head.appendChild(el);
  }
  Object.keys(attrs||{}).forEach(function(k){ el.setAttribute(k,attrs[k]); });
  return el;
}
function setMetaName(name,content){
  ensureHeadTag('meta[name="'+name+'"]','meta',{name:name,content:String(content==null?'':content)});
}
function setMetaProp(prop,content){
  ensureHeadTag('meta[property="'+prop+'"]','meta',{property:prop,content:String(content==null?'':content)});
}
function setCanonical(href){
  ensureHeadTag('link[rel="canonical"]','link',{rel:'canonical',href:href});
}
function setJsonLd(obj){
  var el=document.getElementById('agrovel-jsonld');
  if(!el){
    el=document.createElement('script');
    el.type='application/ld+json';
    el.id='agrovel-jsonld';
    document.head.appendChild(el);
  }
  el.textContent=JSON.stringify(obj).replace(/</g,'\\u003c');
}
function breadcrumbLd(items){
  return {
    '@type':'BreadcrumbList',
    itemListElement:items.map(function(it,i){
      return {'@type':'ListItem',position:i+1,name:it.name,item:it.url||undefined};
    })
  };
}
function storeLd(){
  return {
    '@type':'Store',
    '@id':AGROVEL_ORIGIN+'/#store',
    name:'Agrovel Agroveterinária',
    url:AGROVEL_ORIGIN+'/',
    image:AGROVEL_ORIGIN+'/img/logo.webp',
    logo:AGROVEL_ORIGIN+'/img/logo.webp',
    description:'Agroveterinária em Ijuí, RS. Rações, medicamentos veterinários, equipamentos, sementes e soluções para o campo e para o seu pet.',
    telephone:'+555533324124',
    address:{
      '@type':'PostalAddress',
      streetAddress:'Av. 21 de Abril, 1004 - Bairro Osvaldo Aranha',
      addressLocality:'Ijuí',
      addressRegion:'RS',
      postalCode:'98703-498',
      addressCountry:'BR'
    },
    sameAs:['https://www.instagram.com/agrovelagroveterinaria'],
    openingHoursSpecification:[
      {'@type':'OpeningHoursSpecification',dayOfWeek:['Monday','Tuesday','Wednesday','Thursday','Friday'],opens:'08:00',closes:'12:00'},
      {'@type':'OpeningHoursSpecification',dayOfWeek:['Monday','Tuesday','Wednesday','Thursday','Friday'],opens:'13:30',closes:'17:54'}
    ]
  };
}
function websiteLd(){
  return {
    '@type':'WebSite',
    '@id':AGROVEL_ORIGIN+'/#website',
    url:AGROVEL_ORIGIN+'/',
    name:'Agrovel',
    inLanguage:'pt-BR',
    publisher:{'@id':AGROVEL_ORIGIN+'/#store'},
    potentialAction:{
      '@type':'SearchAction',
      target:AGROVEL_ORIGIN+'/?q={search_term_string}',
      'query-input':'required name=search_term_string'
    }
  };
}
function productLd(p,route,fallbackImage){
  var url=absoluteUrl(route);
  var item={
    '@type':'Product',
    '@id':url+'#product',
    name:p.name,
    description:truncateText(plainText(p.description),5000),
    sku:p.sku||p.id,
    url:url,
    image:(Array.isArray(p.images)&&p.images.length?p.images.slice(0,6):[fallbackImage])
  };
  if(p.category) item.category=p.category;
  if(p.brand) item.brand={'@type':'Brand',name:p.brand};
  if(p.species) item.audience={'@type':'PeopleAudience',name:p.species};
  var price=Number(p.price);
  if(isFinite(price)&&price>0){
    item.offers={
      '@type':'Offer',
      price:price.toFixed(2),
      priceCurrency:'BRL',
      url:url,
      availability:(p.stock===0?'https://schema.org/OutOfStock':'https://schema.org/InStock'),
      seller:{'@type':'Organization',name:'Agrovel Agroveterinária'}
    };
  }
  return {
    '@context':'https://schema.org',
    '@graph':[
      item,
      breadcrumbLd([
        {name:'Início',url:AGROVEL_ORIGIN+'/'},
        {name:p.category||'Catálogo',url:p.category?absoluteUrl('categoria/'+categorySlug(p.category)+'/'):AGROVEL_ORIGIN+'/'},
        {name:p.name,url:url}
      ])
    ]
  };
}
function newsLd(n,route,fallbackImage){
  var url=absoluteUrl(route);
  var img=[newsImageUrl(n)||fallbackImage];
  var item={
    '@type':'BlogPosting',
    '@id':url+'#article',
    headline:n.title,
    description:truncateText(plainText(n.excerpt||n.content),300),
    image:img,
    url:url,
    mainEntityOfPage:{'@type':'WebPage','@id':url},
    inLanguage:'pt-BR',
    author:{'@type':'Person',name:BLOG_AUTHOR_NAME},
    publisher:{'@type':'Organization',name:'Agrovel',logo:{'@type':'ImageObject',url:AGROVEL_ORIGIN+'/img/logo.webp'}}
  };
  var d1=new Date(n.createdAt);
  if(!isNaN(d1.getTime())) item.datePublished=d1.toISOString();
  var d2=new Date(n.updatedAt||n.createdAt);
  if(!isNaN(d2.getTime())) item.dateModified=d2.toISOString();
  if(n.category) item.articleSection=n.category;
  if(Array.isArray(n.tags)&&n.tags.length) item.keywords=n.tags.join(', ');
  return {
    '@context':'https://schema.org',
    '@graph':[
      item,
      breadcrumbLd([
        {name:'Início',url:AGROVEL_ORIGIN+'/'},
        {name:'AGROVEL Informa',url:AGROVEL_ORIGIN+'/blog/'},
        {name:n.title,url:url}
      ])
    ]
  };
}
function categoryLd(cat,route){
  var url=absoluteUrl(route);
  return {
    '@context':'https://schema.org',
    '@graph':[
      {
        '@type':'CollectionPage',
        '@id':url+'#collection',
        name:cat+' | Agrovel',
        url:url,
        description:'Produtos da categoria '+cat+' na Agrovel Agroveterinária em Ijuí, RS.',
        isPartOf:{'@id':AGROVEL_ORIGIN+'/#website'}
      },
      breadcrumbLd([
        {name:'Início',url:AGROVEL_ORIGIN+'/'},
        {name:cat,url:url}
      ])
    ]
  };
}
// Preserva a URL gerada pelo build (id + slug) quando ela ja corresponde ao
// produto/post carregado. Sem isso, o canonical podia ser trocado por
// /produto/{id}/ (sem slug) enquanto os dados ainda nao tinham chegado.
function currentRoutePath(){
  var path=rootRelativePath();
  return path?path.replace(/\/+$/,'')+'/':'';
}
function productCanonicalRoute(p){
  var current=currentRoutePath();
  var prefix='produto/'+encodeURIComponent(p.id)+'/';
  if(current&&current.indexOf(prefix)===0) return current;
  return productPath(p.id);
}
function postCanonicalRoute(n){
  var current=currentRoutePath();
  var prefix='blog/'+encodeURIComponent(n.id)+'/';
  if(current&&current.indexOf(prefix)===0) return current;
  return newsPath(n.id);
}
function applySeo(){
  var view=State.view||'catalog';
  var f=Object.assign({},EMPTY_FILTERS);
  try{ f=DB.filters()||f; }catch(e){}
  var title='Agrovel — Mais que Produtos, Soluções';
  var desc='Agrovel Agroveterinária em Ijuí, RS: rações, medicamentos veterinários, equipamentos, sementes, ferramentas e soluções para o campo e para o seu pet.';
  var route='';
  var image=AGROVEL_ORIGIN+'/img/logo.webp';
  var robots='index,follow';
  var json=null;

  if(view==='product'){
    var p=null;
    try{ p=DB.products().find(function(x){return x&&x.id===State.productId}); }catch(e){}
    if(p){
      route=productCanonicalRoute(p);
      title=p.name+' | Agrovel';
      desc=truncateText(plainText(p.description)||('Consulte '+p.name+' na Agrovel. Atendimento especializado em Ijuí - RS.'),158);
      if(p.images&&p.images[0]) image=p.images[0];
      json=productLd(p,route,image);
    }else{
      // Produto ainda nao carregado (ou inexistente): preserva o <head>
      // estatico gerado pelo build. O fallback fixo sobrescrevia titulo,
      // descricao e canonical de todas as paginas de produto.
      return;
    }
  }else if(view==='blog-post'){
    var n=null;
    try{ n=(DB.news()||[]).find(function(x){return x&&x.id===State.newsId}); }catch(e){}
    if(n){
      route=postCanonicalRoute(n);
      title=n.title+' | AGROVEL Informa';
      desc=truncateText(plainText(n.excerpt||n.content)||('Leia '+n.title+' no AGROVEL Informa.'),158);
      image=newsImageUrl(n);
      json=newsLd(n,route,image);
    }else{
      // Post ainda nao carregado: mantem os metadados estaticos do build.
      return;
    }
  }else if(view==='blog'){
    route='blog/';
    title='AGROVEL Informa — Notícias e dicas do agronegócio | Agrovel';
    desc='Acompanhe notícias, dicas de manejo, sanidade animal e novidades do agronegócio no blog AGROVEL Informa.';
    if(State.blogSearch||State.blogCategory) robots='noindex,follow';
    json={'@context':'https://schema.org','@graph':[websiteLd(),storeLd(),breadcrumbLd([{name:'Início',url:AGROVEL_ORIGIN+'/'},{name:'AGROVEL Informa',url:absoluteUrl('blog/')}])]};
  }else if(view==='about'){
    route='sobre/';
    title='Sobre a Agrovel — 30 anos em Ijuí, RS | Agrovel';
    desc='Há 30 anos a Agrovel Agroveterinária atende produtores rurais, criadores e tutores em Ijuí, RS, com produtos de procedência e orientação técnica.';
    json={'@context':'https://schema.org','@graph':[websiteLd(),storeLd(),breadcrumbLd([{name:'Início',url:AGROVEL_ORIGIN+'/'},{name:'Sobre',url:absoluteUrl('sobre/')}])]};
  }else if(view==='cart'){
    route='carrinho/'; robots='noindex,nofollow'; title='Meu Carrinho | Agrovel'; desc='Carrinho de compras da Agrovel.';
  }else if(view==='checkout'){
    route='checkout/'; robots='noindex,nofollow'; title='Finalizar Pedido | Agrovel'; desc='Finalize seu pedido na Agrovel.';
  }else if(view==='login'){
    route='login/'; robots='noindex,nofollow'; title='Área Administrativa | Agrovel'; desc='Acesso restrito à área administrativa da Agrovel.';
  }else if(view==='confirmation'){
    route=State.orderId?('pedido/'+encodeURIComponent(State.orderId)+'/'):'pedido/';
    robots='noindex,nofollow'; title='Pedido Confirmado | Agrovel'; desc='Confirmação de pedido da Agrovel.';
  }else if(view==='admin'){
    route='admin/'+(State.adminSection&&State.adminSection!=='dashboard'?encodeURIComponent(State.adminSection)+'/':'');
    robots='noindex,nofollow'; title='Painel Administrativo | Agrovel'; desc='Painel administrativo da Agrovel.';
  }else if(view==='not-found'){
    route='404.html'; robots='noindex,nofollow'; title='Página não encontrada | Agrovel';
    desc='O endereço que você tentou abrir não existe ou foi movido. Volte ao catálogo da Agrovel.';
    json={'@context':'https://schema.org','@type':'WebPage','name':title,'url':absoluteUrl('404.html'),'inLanguage':'pt-BR'};
  }else{
    var rawSlug=State.categorySlug;
    var cat=rawSlug?resolveCategorySlug(rawSlug):(f.category||'');
    if(cat){
      route='categoria/'+categorySlug(cat)+'/';
      title=cat+' | Agrovel';
      desc='Produtos da categoria '+cat+' na Agrovel Agroveterinária em Ijuí, RS. Consulte disponibilidade e fale com um vendedor.';
      json=categoryLd(cat,route);
    }else if(rawSlug){
      route='categoria/'+rawSlug+'/';
      var slugLabel=slugToTitle(rawSlug);
      title=slugLabel+' | Agrovel';
      desc='Produtos da categoria '+slugLabel+' na Agrovel Agroveterinária em Ijuí, RS. Consulte disponibilidade e fale com um vendedor.';
      json=categoryLd(slugLabel,route);
    }else{
      route='';
      title='Agrovel — Catálogo de produtos para o campo e seu pet';
      desc='Catálogo da Agrovel Agroveterinária em Ijuí, RS: rações, medicamentos veterinários, equipamentos, ferramentas, sementes, fertilizantes e produtos pet.';
      json={'@context':'https://schema.org','@graph':[websiteLd(),storeLd()]};
    }
    if(f.search||f.species||f.brand||(f.sort&&f.sort!=='views')) robots='noindex,follow';
  }

  var canonical=absoluteUrl(route);
  document.title=title;
  setMetaName('description',desc);
  setMetaName('robots',robots);
  setCanonical(canonical);
  setMetaProp('og:type',view==='blog-post'?'article':'website');
  setMetaProp('og:site_name','Agrovel');
  setMetaProp('og:title',title);
  setMetaProp('og:description',desc);
  setMetaProp('og:url',canonical);
  setMetaProp('og:image',image);
  setMetaName('twitter:card','summary_large_image');
  setMetaName('twitter:title',title);
  setMetaName('twitter:description',desc);
  setMetaName('twitter:image',image);
  setJsonLd(json||{'@context':'https://schema.org','@graph':[websiteLd(),storeLd()]});
}

function renderUserMenu(){
  const u=DB.currentUser();
  const el=document.getElementById('user-menu');
  if(u){
    const role=u.role||'admin';
    const roleColors={admin:'bg-green-500',seller:'bg-blue-500',guest:'bg-gray-500'};
    const roleLabels={admin:'Admin',seller:'Vendedor',guest:'Convidado'};
    const color=roleColors[role]||'bg-green-500';
    const name=esc(u.name||u.email||'Conta');
    const email=esc(u.email||'');
    const avatar=esc(u.avatar||googleInitials(u.name,u.email));
    el.innerHTML='<div class="flex items-center gap-2">'+
      ((role==='admin'||role==='seller')?'<button onclick="navigate(\'admin\')" class="text-xs bg-green-700 hover:bg-green-600 text-white px-3 py-1.5 rounded-lg transition-colors"><i class="fas fa-cog mr-1"></i>Painel</button>':'')+
      '<div class="flex items-center gap-2 cursor-pointer group relative">'+
        '<div class="w-8 h-8 '+color+' rounded-full flex items-center justify-center text-white text-xs font-bold">'+avatar+'</div>'+
        '<span class="text-sm hidden md:block">'+esc(String(u.name||'').split(' ')[0])+'</span>'+
        '<div class="absolute right-0 top-full mt-1 bg-white rounded-xl shadow-xl border border-green-100 p-2 min-w-48 hidden group-hover:block z-50">'+
          '<div class="px-3 py-2 border-b border-green-50 mb-1">'+
            '<div class="text-sm font-semibold text-gray-800">'+name+'</div>'+
            '<div class="text-xs text-gray-400">'+email+'</div>'+
            '<span class="text-xs px-2 py-0.5 rounded-full '+color+' text-white mt-1 inline-block">'+(roleLabels[role]||role)+'</span>'+
          '</div>'+
          '<button onclick="logout()" class="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"><i class="fas fa-sign-out-alt mr-2"></i>Sair</button>'+
        '</div>'+
      '</div>'+
    '</div>';
  } else {
    el.innerHTML='';
  }
}

// ============================================================
// HERO CAROUSEL (Destaques)
// ============================================================
var featCarouselTimer=null;
var featCarouselProgressTimer=null;
var featCarouselIndex=0;
var featCarouselLength=0;

// Estilos do carrossel de destaques. Ficam no app.js (e nao no index.html)
// porque o catalogo tambem e renderizado dentro das paginas de categoria e
// produto quando o usuario navega pelo SPA.
function injectFeatStyles(){
  if(document.getElementById('feat-carousel-styles')) return;
  var style=document.createElement('style');
  style.id='feat-carousel-styles';
  style.textContent=`
/* ===== Carrossel de destaques ===== */
#featured-carousel{overflow:hidden;padding-bottom:2px}
#featured-track .carousel-slide{padding:6px 6px 0}
.feat-card{position:relative;display:grid;grid-template-columns:1.06fr .94fr;height:clamp(480px,38vw,540px);border-radius:28px;overflow:hidden;background:#f8fafc;box-shadow:0 28px 70px -22px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.07);cursor:pointer}
.feat-card--flip{grid-template-columns:.94fr 1.06fr}
.feat-card--flip .feat-media{order:2}
.feat-card--flip .feat-info{order:1}
.feat-media{position:relative;overflow:hidden;background:linear-gradient(150deg,#ffffff 0%,#f9fefb 55%,#effbf4 100%)}
.feat-media-bg{position:absolute;inset:-14%;background-size:cover;background-position:center;filter:blur(46px) saturate(1.08);opacity:.22;transform:scale(1.18);pointer-events:none}
.feat-media::before{content:'';position:absolute;inset:0;z-index:1;background:radial-gradient(ellipse at 30% 18%,rgba(255,255,255,.55),transparent 62%);pointer-events:none}
.feat-media-img{position:relative;z-index:2;transition:transform .7s cubic-bezier(.22,1,.36,1)}
.feat-card:hover .feat-media-img{transform:scale(1.045)}
.feat-media-sheen{position:absolute;inset:0;z-index:3;pointer-events:none;background:linear-gradient(to right,rgba(249,254,251,.95),rgba(249,254,251,0) 15%,rgba(249,254,251,0) 85%,rgba(249,254,251,.95)),linear-gradient(to bottom,rgba(249,254,251,.95),rgba(249,254,251,0) 14%),linear-gradient(to top,rgba(5,46,22,.07),transparent 30%)}
.feat-media--empty{display:flex;align-items:center;justify-content:center;background:linear-gradient(145deg,#065f46,#052e16)}
.feat-media-empty{position:relative;z-index:2;font-size:4rem;color:rgba(251,191,36,.65)}
.feat-info{position:relative;display:flex;flex-direction:column;justify-content:center;padding:46px;background:linear-gradient(160deg,#052e16 0%,#14532d 55%,#065f46 100%);color:#fff;overflow:hidden}
.feat-info::before{content:'';position:absolute;width:340px;height:340px;top:-130px;right:-120px;border-radius:50%;background:radial-gradient(circle,rgba(245,158,11,.3),transparent 66%);pointer-events:none}
.feat-info::after{content:'';position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.14) 1px,transparent 1px);background-size:24px 24px;opacity:.22;pointer-events:none}
.feat-info-inner{position:relative;z-index:1;display:flex;flex-direction:column;gap:16px}
.feat-badges{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.feat-pill{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;font-size:.72rem;font-weight:700;line-height:1;letter-spacing:.02em}
.feat-pill--amber{background:#fbbf24;color:#052e16;box-shadow:0 10px 24px -10px rgba(251,191,36,.75)}
.feat-pill--glass{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);color:#dcfce7;font-weight:600;backdrop-filter:blur(8px)}
.feat-title{margin:0;font-size:clamp(1.65rem,2.55vw,2.6rem);line-height:1.08;font-weight:800;letter-spacing:-.02em;color:#fff;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;text-shadow:0 3px 24px rgba(0,0,0,.25)}
.feat-desc{margin:0;font-size:1rem;line-height:1.65;color:rgba(220,252,231,.84);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.feat-cta-row{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin-top:6px}
.feat-cta{display:inline-flex;align-items:center;gap:10px;background:#fbbf24;color:#052e16;font-weight:800;font-size:.95rem;padding:13px 22px;border-radius:14px;box-shadow:0 18px 34px -16px rgba(251,191,36,.8);transition:background .25s,transform .25s}
.feat-card:hover .feat-cta{background:#fcd34d;transform:translateY(-1px)}
.feat-cta-arrow{font-size:.8rem;transition:transform .25s}
.feat-card:hover .feat-cta-arrow{transform:translateX(4px)}
.feat-note{display:inline-flex;align-items:center;gap:8px;font-size:.8rem;font-weight:600;color:rgba(209,250,229,.72)}
.feat-note i{color:#34d399}
.feat-anim{opacity:0;transform:translateY(18px)}
#featured-track .carousel-slide.is-active .feat-anim{animation:featRise .65s cubic-bezier(.22,1,.36,1) forwards;animation-delay:var(--feat-delay,0s)}
@keyframes featRise{to{opacity:1;transform:none}}
.feat-nav{display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:16px}
#featured-carousel .carousel-dots{position:static;left:auto;transform:none;margin:0;justify-content:center}
#featured-carousel .carousel-progress{position:static;left:auto;right:auto;bottom:auto;width:160px;max-width:45%;height:3px;transform:scaleX(0);transform-origin:left center;border-radius:999px;transition:transform .1s linear}
.feat-hero-inner{padding-top:22px;padding-bottom:20px}
.feat-hero-head{margin-bottom:16px}
@media (min-width:768px){
  .feat-hero-inner{padding-top:30px;padding-bottom:26px}
  .feat-hero-head{margin-bottom:22px}
}
#featured-carousel .carousel-arrow{width:46px;height:46px;background:rgba(6,46,26,.55);border-color:rgba(255,255,255,.28)}
#featured-carousel .carousel-arrow:hover{background:rgba(6,46,26,.8)}
@media (max-width:899px){
  #featured-track .carousel-slide{padding:2px 0 0}
  .feat-card{display:flex;flex-direction:column;height:auto;border-radius:22px;box-shadow:0 18px 44px -18px rgba(0,0,0,.6)}
  .feat-card--flip .feat-media,.feat-card--flip .feat-info{order:initial}
  .feat-media{height:min(52vh,330px);min-height:250px;flex:none}
  .feat-media-img.img-contain{padding:2%!important}
  .feat-media::before{background:radial-gradient(ellipse at 50% 20%,rgba(255,255,255,.35),transparent 60%)}
  .feat-media-sheen{height:auto;background:linear-gradient(to right,rgba(249,254,251,.9),rgba(249,254,251,0) 7%,rgba(249,254,251,0) 93%,rgba(249,254,251,.9)),linear-gradient(to bottom,rgba(249,254,251,.9),rgba(249,254,251,0) 9%),linear-gradient(to top,rgba(5,46,22,.16),transparent 28%)}
  .feat-info{padding:20px 18px 22px;background:linear-gradient(165deg,#052e16,#14532d)}
  .feat-info::before{width:240px;height:240px;top:-120px;right:-100px}
  .feat-info-inner{gap:11px}
  .feat-badges{gap:6px}
  .feat-pill{font-size:.66rem;padding:5px 10px}
  .feat-title{font-size:1.32rem;line-height:1.15;-webkit-line-clamp:2}
  .feat-desc{font-size:.86rem;line-height:1.5;-webkit-line-clamp:2}
  .feat-cta-row{margin-top:2px;gap:10px}
  .feat-cta{width:100%;justify-content:center;padding:12px 18px;font-size:.9rem}
  .feat-note{display:none}
  .feat-nav{margin-top:12px;gap:8px}
  #featured-carousel .carousel-arrow{top:26%;width:34px;height:34px;font-size:13px}
  #featured-carousel .carousel-arrow.prev{left:10px}
  #featured-carousel .carousel-arrow.next{right:10px}
}
@media (prefers-reduced-motion: reduce){
  #featured-track .carousel-slide.is-active .feat-anim{animation:none;opacity:1;transform:none}
  .feat-card:hover .feat-media-img{transform:none}
}
`;
  document.head.appendChild(style);
}

// FOCAL POINT: area de interesse da foto (percentuais x/y alinhados a p.images)
function focalOf(p,i){
  var f=(p&&p.focalPoints&&p.focalPoints[i]);
  return (f&&typeof f.x==='number'&&typeof f.y==='number'&&f.x>=0&&f.x<=100&&f.y>=0&&f.y<=100)?f:null;
}
function imgFocal(p,i){
  var f=focalOf(p,i);
  return f?'object-position:'+f.x+'% '+f.y+'%;':'';
}
function cartFocal(item){
  var p=DB.products().find(function(x){return x.id===item.productId});
  return imgFocal(p,0);
}

// ADAPTIVE IMAGE SYSTEM
// sem focal point → object-contain (mostra imagem inteira, centralizada)
// com focal point → object-cover (corte escolhido pelo admin)
function _padStr(px){return 'padding:'+px+';';}
function imgFrame(src,p,i,opts){
  opts=opts||{};
  var f=focalOf(p,i);
  var useCover=!!(f&&opts.cover!==false);
  var pad=opts.pad!==undefined?opts.pad:'5%';
  var mainStyle=useCover?'object-position:'+f.x+'% '+f.y+'%;':_padStr(pad);
  var mainCls=useCover?'img-cover':'img-contain';
  var extra=opts.extra||'';
  if(opts.hover) extra+=' group-hover:scale-105 transition-transform duration-500';
  var fp=opts.fp?' fetchpriority="'+opts.fp+'"':'';
  var srcset=opts.srcset?' srcset="'+opts.srcset+'" sizes="'+(opts.sizes||'100vw')+'"':'';
  return '<img src="'+src+'"'+srcset+' decoding="async"'+fp+' alt="'+(opts.alt||'')+'" '+(opts.lazy?'loading="lazy" ':'')+'style="'+mainStyle+'" class="'+mainCls+' '+extra+'">';
}

function thumbImg(src,p,i,alt,lazy){
  var f=focalOf(p,i);
  var style=f?'object-position:'+f.x+'% '+f.y+'%':'';
  var cls=f?'img-cover':'img-contain';
  return '<img src="'+src+'" alt="'+alt+'" '+(lazy?'loading="lazy" ':'')+'style="'+style+'" class="'+cls+'">';
}

function cartImg(item){
  var p=DB.products().find(function(x){return x.id===item.productId});
  var f=focalOf(p,0);
  // Miniatura do carrinho: usa a versao leve (thumbs[0]) quando existir.
  var src=item.image||(p&&p.thumbs&&p.thumbs[0])||(p&&p.images&&p.images[0])||'';
  var style=f?'object-position:'+f.x+'% '+f.y+'%':'padding:3px';
  var cls=f?'object-cover w-full h-full':'object-contain w-full h-full';
  return '<img src="'+src+'" alt="" style="'+style+'" class="'+cls+'">';
}

// Imagem da grade: quando existe miniatura (thumbs[0]) servida pelo Storage,
// ela e a imagem PADRAO do card (catalogo leve: o celular baixa ~480px em vez
// da foto de 900px). O srcset deixa a foto completa so para telas grandes com
// alta densidade de pixels. Refs locais (idb:)/base64 sao ignorados no srcset
// para nao quebrar a selecao do navegador.
function productThumbURL(p){
  var t=p&&p.thumbs&&p.thumbs[0];
  if(!t) return '';
  var s=String(t);
  if(s.indexOf('http')!==0) return '';
  return s;
}
function cardImgOpts(p,base){
  var t=productThumbURL(p);
  var main=(p&&p.images&&p.images[0])||'';
  if(!t||!main||t===main) return base;
  base.srcset=t+' 480w, '+main+' 900w';
  base.sizes='(max-width: 640px) 50vw, 300px';
  return base;
}
// src do card do catalogo: miniatura quando existir (carregamento leve),
// foto completa apenas como fallback de produtos ainda sem miniatura.
function productCardImgSrc(p){
  var t=productThumbURL(p);
  if(t) return t;
  return (p&&p.images&&p.images[0])||'';
}
// Card do catalogo: produto sem foto (ex.: documento leve antes da migracao
// das imagens) mostra um marcador em vez de uma imagem quebrada.
function productCardImgHTML(p){
  var src=productCardImgSrc(p);
  if(!src) return '<div class="w-full h-full flex items-center justify-center bg-green-50 text-green-200"><i class="fas fa-image text-4xl"></i></div>';
  return imgFrame(src,p,0,cardImgOpts(p,{alt:p.name,hover:true,pad:'6%',lazy:true}));
}
// Midia do slide de destaque: foto inteira (contain) ou corte escolhido pelo
// admin (cover), sempre sobre um fundo desfocado da propria foto. O fundo
// preenche as sobras laterais e faz a imagem "ocupar" o painel inteiro sem
// cortar o produto.
function carouselMediaHTML(opts){
  opts=opts||{};
  var src=opts.src||'';
  var f=opts.focal||null;
  if(!src){
    return '<div class="feat-media feat-media--empty">'+
      '<div class="feat-media-empty"><i class="fas '+(opts.icon||'fa-image')+'"></i></div>'+
    '</div>';
  }
  var bg=/^https?:/i.test(src)?'<div class="feat-media-bg" style="background-image:url('+src+')" aria-hidden="true"></div>':'';
  var style=f?'object-position:'+f.x+'% '+f.y+'%;':'padding:'+(opts.pad||'4%')+';';
  var cls=f?'img-cover':'img-contain';
  var attrs='';
  if(opts.srcset) attrs+=' srcset="'+opts.srcset+'" sizes="'+(opts.sizes||'100vw')+'"';
  if(opts.lazy) attrs+=' loading="lazy"';
  if(opts.priority) attrs+=' fetchpriority="'+opts.priority+'"';
  var img=opts.idb
    ?'<img data-idb="'+src+'" decoding="async" alt="'+(opts.alt||'')+'" class="feat-media-img '+cls+'" style="'+style+'">'
    :'<img src="'+src+'"'+attrs+' decoding="async" alt="'+(opts.alt||'')+'" class="feat-media-img '+cls+'" style="'+style+'">';
  return '<div class="feat-media">'+bg+img+'<div class="feat-media-sheen"></div></div>';
}
// Imagem do produto no carrossel: a miniatura (480px) vira o src padrao e a
// foto grande so entra no srcset para telas grandes. Antes o slide baixava a
// foto de ~900px em qualquer aparelho, inclusive no celular.
function carouselProductMediaHTML(p,i){
  var thumb=productThumbURL(p);
  var full=(p&&p.images&&p.images[0])||'';
  var src=thumb||full||'';
  var opts={src:src,focal:focalOf(p,0),alt:p.name,pad:'4%',priority:(i===0?'high':'low'),lazy:i>0};
  if(thumb&&full&&thumb!==full){
    opts.srcset=thumb+' 480w, '+full+' 900w';
    opts.sizes='(max-width: 899px) 100vw, 700px';
  }
  if(src&&String(src).indexOf('idb:')===0) opts.idb=true;
  return carouselMediaHTML(opts);
}
function carouselCampaignMediaHTML(c,i){
  var img=(c&&c.image)||'';
  if(!img) return carouselMediaHTML({icon:'fa-star'});
  return carouselMediaHTML({
    src:img,
    focal:{x:50,y:50},
    alt:(c&&c.title)||'',
    priority:(i===0?'high':'low'),
    lazy:i>0,
    idb:String(img).indexOf('idb:')===0
  });
}

function getCarouselHighlights(){
  var seen={}, products=[], byId={};
  DB.products().forEach(function(p){ if(p&&p.id) byId[p.id]=p; });
  function add(p){
    if(!p||!p.id||!p.active||!p.featured||seen[p.id]) return;
    seen[p.id]=1; products.push(p);
  }
  // Buffer proprio dos destaques (busca dedicada) abre o carrossel ja
  // completo, mesmo que o catalogo ainda esteja carregando em lotes. Quando o
  // produto ja esta no catalogo local, vale a versao local: ela reflete alteracoes
  // feitas no painel depois que o buffer foi montado (ligar/desligar destaque).
  try{ DB.featuredProducts().forEach(function(p){ add(byId[p.id]||p); }); }catch(e){}
  DB.products().forEach(add);
  products=products.slice(0,7);
  var items=products.map(function(p){return{type:'product',p:p}});
  var camps=(DB.highlights()||[]).filter(function(h){return h&&h.active});
  camps.forEach(function(c){items.push({type:'campaign',c:c})});
  return items;
}

// Total de produtos marcados como destaque, contando tambem o buffer proprio
// de destaques (nem sempre o catalogo esta completo quando o painel abre).
// A dedupe e feita por id ANTES de olhar a flag, para que a copia antiga do
// buffer nao conte de novo um produto que o painel acabou de desligar.
function featuredProductCount(excludeId){
  var seen={}, n=0;
  function add(p){
    if(!p||!p.id||p.id===excludeId||seen[p.id]) return;
    seen[p.id]=1;
    if(p.featured) n++;
  }
  DB.products().forEach(add);
  try{ DB.featuredProducts().forEach(add); }catch(e){}
  return n;
}

function carouselSlideForItem(item,i,total){
  var isCampaign=!!(item&&item.type==='campaign');
  var c=isCampaign?(item.c||{}):null;
  var p=isCampaign?null:(item.p||item);
  // No desktop as colunas alternam a cada slide: produto de um lado,
  // informacoes do outro (e vice-versa no slide seguinte).
  var flip=(i%2===1);
  var media=isCampaign?carouselCampaignMediaHTML(c,i):carouselProductMediaHTML(p,i);
  var title=isCampaign?(c.title||'Campanha Agrovel'):p.name;
  var desc=isCampaign
    ?(c.text||'Confira as novidades e as condi\u00e7\u00f5es especiais da Agrovel para o campo e o seu pet.')
    :(esc(productDescExcerpt(p.description,220))||'Produto de alta qualidade para o campo e seus animais.');
  var badges='';
  if(isCampaign){
    badges='<span class="feat-pill feat-pill--amber"><i class="fas fa-bullhorn"></i> Campanha '+(i+1)+'/'+total+'</span>'+
      '<span class="feat-pill feat-pill--glass"><i class="fas fa-store"></i> Agrovel</span>';
  }else{
    badges='<span class="feat-pill feat-pill--amber"><i class="fas fa-star"></i> Destaque '+(i+1)+'/'+total+'</span>'+
      (p.category?'<span class="feat-pill feat-pill--glass">'+p.category+'</span>':'')+
      (p.brand?'<span class="feat-pill feat-pill--glass">'+p.brand+'</span>':'');
  }
  var cta=isCampaign
    ?'<span class="feat-cta"><i class="fas fa-store"></i> Conhe\u00e7a a Agrovel <i class="fas fa-arrow-right feat-cta-arrow"></i></span>'
    :'<span class="feat-cta"><i class="fas fa-shopping-bag"></i> Ver produto <i class="fas fa-arrow-right feat-cta-arrow"></i></span>';
  var note=isCampaign?'':'<span class="feat-note"><i class="fab fa-whatsapp"></i> Valores e disponibilidade sob consulta</span>';
  var action=isCampaign?"navigate('catalog')":"navigate('product',{productId:'"+p.id+"'})";
  return '<div class="carousel-slide'+(i===0?' is-active':'')+'" data-slide="'+i+'">'+
    '<article class="feat-card'+(flip?' feat-card--flip':'')+'" onclick="'+action+'">'+
      media+
      '<div class="feat-info"><div class="feat-info-inner">'+
        '<div class="feat-badges feat-anim" style="--feat-delay:.05s">'+badges+'</div>'+
        '<h2 class="feat-title feat-anim" style="--feat-delay:.12s">'+title+'</h2>'+
        '<p class="feat-desc feat-anim" style="--feat-delay:.19s">'+desc+'</p>'+
        '<div class="feat-cta-row feat-anim" style="--feat-delay:.26s">'+cta+note+'</div>'+
      '</div></div>'+
    '</article>'+
  '</div>';
}

function renderFeaturedCarousel(featured){
  injectFeatStyles();
  featCarouselIndex=0;
  featCarouselLength=featured.length;
  if(!featured.length){
    return'<section class="relative bg-gradient-to-br from-green-900 via-green-800 to-emerald-900 text-white overflow-hidden">'+
      '<div class="relative max-w-7xl mx-auto px-4 py-24 text-center">'+
        '<div class="inline-flex items-center gap-2 bg-amber-500/90 text-green-950 px-5 py-2 rounded-full text-sm font-bold mb-4 shadow-lg"><i class="fas fa-medal"></i> Desde 1996 &bull; Iju&iacute; - RS</div>'+
        '<h1 class="text-5xl md:text-6xl font-bold leading-tight mb-6">Mais que Produtos, <span class="text-amber-400">Soluções</span></h1>'+
      '</div>'+
    '</section>';
  }
  var slides=featured.map(function(item,i){return carouselSlideForItem(item,i,featured.length)}).join('');

  var dots='';
  for(var i=0;i<featured.length;i++){
    dots+='<button class="carousel-dot'+(i===0?' active':'')+'" onclick="featGoTo('+i+')" aria-label="Destaque '+(i+1)+'"></button>';
  }

  return'<section class="relative bg-gradient-to-br from-green-900 via-green-800 to-emerald-900 text-white overflow-hidden">'+
    '<div class="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(245,158,11,0.12),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(16,185,129,0.15),transparent_55%)]"></div>'+
    '<div class="relative max-w-7xl mx-auto px-4 feat-hero-inner">'+
      '<div class="text-center feat-hero-head">'+
        '<div class="inline-flex items-center gap-2 bg-amber-500/90 text-green-950 px-5 py-2 rounded-full text-sm font-bold mb-4 shadow-lg"><i class="fas fa-medal"></i> Desde 1996 &bull; Iju&iacute; - RS</div>'+
        '<h1 class="text-3xl md:text-5xl lg:text-6xl font-bold leading-tight">Mais que <span class="text-amber-400">Produtos, Soluções!</span></h1>'+
      '</div>'+
      '<div class="carousel relative" id="featured-carousel" tabindex="0" role="region" aria-roledescription="carrossel" aria-label="Destaques Agrovel" onmouseenter="featPause(true)" onmouseleave="featPause(false)">'+
        '<div class="carousel-track" id="featured-track">'+slides+'</div>'+
        '<button class="carousel-arrow prev" onclick="featMove(-1)" aria-label="Destaque anterior"><i class="fas fa-chevron-left"></i></button>'+
        '<button class="carousel-arrow next" onclick="featMove(1)" aria-label="Pr\u00f3ximo destaque"><i class="fas fa-chevron-right"></i></button>'+
        '<div class="feat-nav">'+
          '<div class="carousel-dots" id="featured-dots">'+dots+'</div>'+
          '<div class="carousel-progress" id="featured-progress"></div>'+
        '</div>'+
      '</div>'+
    '</div>'+
  '</section>';
}

function featGoTo(i,fromTimer){
  if(i<0||i>=featCarouselLength)return;
  featCarouselIndex=i;
  var track=document.getElementById('featured-track');
  if(track){
    track.style.transform='translateX(-'+(i*100)+'%)';
    var slides=track.querySelectorAll('.carousel-slide');
    for(var s=0;s<slides.length;s++){
      slides[s].classList.toggle('is-active',s===i);
    }
  }
  var dots=document.querySelectorAll('#featured-dots .carousel-dot');
  for(var d=0;d<dots.length;d++){
    dots[d].classList.toggle('active',d===i);
  }
  // Navegacao manual ganha o ciclo completo de 6s de novo; o avanco
  // automatico nao reinicia o intervalo (ele ja esta no ritmo certo).
  if(!featPaused){
    featStartProgress();
    if(!fromTimer) featRestartTimer();
  }
}

function featMove(dir){
  if(!featCarouselLength)return;
  featGoTo((featCarouselIndex+dir+featCarouselLength)%featCarouselLength);
}

function featStartProgress(){
  var bar=document.getElementById('featured-progress');
  if(!bar)return;
  if(featCarouselProgressTimer)clearInterval(featCarouselProgressTimer);
  var start=Date.now();
  var duration=6000;
  bar.style.transform='scaleX(0)';
  featCarouselProgressTimer=setInterval(function(){
    var pct=Math.min(100,((Date.now()-start)/duration)*100);
    bar.style.transform='scaleX('+(pct/100)+')';
    if(pct>=100){clearInterval(featCarouselProgressTimer);featCarouselProgressTimer=null;}
  },60);
}

function featRestartTimer(){
  window.clearInterval(featCarouselTimer);
  featCarouselTimer=null;
  if(!featCarouselLength)return;
  featCarouselTimer=setInterval(function(){
    if(featPaused)return;
    featGoTo((featCarouselIndex+1)%featCarouselLength,true);
  },6000);
}

// Swipe horizontal no celular. Sem isso o carrossel so andava pelos botoes
// pequenos; o gesto natural e arrastar o dedo.
function featBindSwipe(){
  var car=document.getElementById('featured-carousel');
  if(!car||car._featSwipeBound)return;
  car._featSwipeBound=true;
  var x0=null,y0=null,t0=0;
  car.addEventListener('touchstart',function(e){
    if(e.touches.length!==1)return;
    x0=e.touches[0].clientX;
    y0=e.touches[0].clientY;
    t0=Date.now();
  },{passive:true});
  car.addEventListener('touchend',function(e){
    if(x0===null)return;
    var t=e.changedTouches&&e.changedTouches[0];
    if(t){
      var dx=t.clientX-x0,dy=t.clientY-y0;
      if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.15&&Date.now()-t0<900){
        car._featSwiped=true;
        setTimeout(function(){car._featSwiped=false;},450);
        featMove(dx<0?1:-1);
      }
    }
    x0=null;
  },{passive:true});
  // O arrasto nao deve abrir o produto no final do gesto.
  car.addEventListener('click',function(e){
    if(car._featSwiped){
      e.preventDefault();
      e.stopPropagation();
    }
  },true);
  // Teclado: o carrossel recebe o foco e as setas trocam de destaque.
  car.addEventListener('keydown',function(e){
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      featMove(e.key==='ArrowLeft'?-1:1);
    }
  });
  // Em desktop, focar o carrossel (ou os botoes internos) tambem pausa o
  // autoplay para dar tempo de ler. Em toque, isso travaria depois de um toque.
  if(window.matchMedia && window.matchMedia('(hover: hover)').matches){
    car.addEventListener('focusin',function(){featPause(true);});
    car.addEventListener('focusout',function(e){
      if(!car.contains(e.relatedTarget)) featPause(false);
    });
  }
}

function featInit(){
  window.clearInterval(featCarouselTimer);
  featCarouselTimer=null;
  if(!document.getElementById('featured-track'))return;
  featPaused=false;
  featBindSwipe();
  // Campanhas podem usar imagens salvas no IndexDB pelo painel; o catalogo
  // nao resolvia essas referencias e o slide ficava sem foto.
  try{ resolveIdbMedia(document.getElementById('featured-carousel')); }catch(e){}
  featRestartTimer();
  featStartProgress();
}

function initTestimonialsCarousel(){
  var car=document.querySelector('.testimonials-carousel');
  if(!car)return;
  var track=car.querySelector('.carousel-track');
  var slides=car.querySelectorAll('.carousel-slide');
  var prev=car.querySelector('.carousel-arrow.prev');
  var next=car.querySelector('.carousel-arrow.next');
  var dots=car.querySelectorAll('.carousel-dot');
  if(!track||slides.length===0)return;
  var idx=0;
  var timer=null;
  var paused=false;
  var autoplay=Number(car.getAttribute('data-autoplay'))||0;
  if(autoplay<1000) autoplay=4000;
  var pauseOnHover=car.getAttribute('data-pause-on-hover')!=='false';
  function go(i){
    var total=slides.length;
    if(total===0)return;
    idx=((i%total)+total)%total;
    track.style.transform='translateX(-'+(idx*100)+'%)';
    dots.forEach(function(d,k){
      d.classList.toggle('active',k===idx);
    });
  }
  function move(dir){
    go(idx+dir);
  }
  if(prev)prev.addEventListener('click',function(e){e.preventDefault();move(-1);restart();});
  if(next)next.addEventListener('click',function(e){e.preventDefault();move(1);restart();});
  dots.forEach(function(d){
    d.addEventListener('click',function(e){
      e.preventDefault();
      go(Number(d.getAttribute('data-index'))||0);
      restart();
    });
  });
  if(pauseOnHover){
    car.addEventListener('mouseenter',function(){paused=true;clearInterval(timer);});
    car.addEventListener('mouseleave',function(){paused=false;start();});
  }
  function start(){
    clearInterval(timer);
    if(autoplay>0){
      timer=setInterval(function(){
        if(!paused) move(1);
      },autoplay);
    }
  }
  function restart(){
    clearInterval(timer);
    start();
  }
  go(0);
  start();
}
var featPaused=false;
function featPause(p){
  p=!!p;
  // No celular o navegador dispara mouseenter depois do toque: sem este
  // guarda o autoplay ficaria parado para sempre apos o primeiro swipe.
  if(p && window.matchMedia && window.matchMedia('(hover: none)').matches) return;
  if(featPaused===p)return;
  featPaused=p;
  if(p){
    window.clearInterval(featCarouselTimer);
    featCarouselTimer=null;
    if(featCarouselProgressTimer){clearInterval(featCarouselProgressTimer);featCarouselProgressTimer=null;}
  }else{
    featStartProgress();
    featRestartTimer();
  }
}

// ============================================================
// VIEW: CATALOG
// ============================================================
// Paginacao de exibicao: mostra 15 produtos por vez e um botao
// "Carregar mais produtos" p/ nao travar o carregamento do catalogo.
var CATALOG_PAGE_SIZE=15;
var catalogVisibleCount=CATALOG_PAGE_SIZE;

// O loader da logo so entra em cena se a carga realmente demorar: abaixo disso
// a grade fica limpa e os produtos costumam chegar sem passar por ele.
var CATALOG_LOADER_DELAY_MS=500;
var _catalogBootStartTs=Date.now();

// Filtros do catalogo: categorias comecam limitadas a 8 + "Ver Todas as
// Categorias"; Especie Animal e Marca ficam recolhidos por padrao e so
// exibem opcoes relacionadas a categoria selecionada.
var CATALOG_INITIAL_CATS=8;
var catalogShowAllCats=false;
var catalogSpeciesOpen=false;
var catalogBrandOpen=false;

function resetCatalogFilterUI(){
  catalogShowAllCats=false;
  catalogSpeciesOpen=false;
  catalogBrandOpen=false;
}

function resetCatalogPagination(){
  catalogVisibleCount=CATALOG_PAGE_SIZE;
}

function catalogUsingAnyFilter(){
  const f=DB.filters();
  return !!(f.category||f.search||f.species||f.brand);
}

function getSpeciesForCategory(cat){
  if(!cat) return getAllSpecies();
  return [...new Set(DB.products().filter(function(p){return p.active&&p.category===cat&&p.species}).map(function(p){return p.species}))].sort();
}
function getBrandsForCategory(cat){
  if(!cat) return getAllBrands();
  return [...new Set(DB.products().filter(function(p){return p.active&&p.category===cat&&p.brand}).map(function(p){return p.brand}))].sort();
}

function toggleAllCategories(){
  catalogShowAllCats=!catalogShowAllCats;
  render();
}
function toggleFilterSection(which){
  if(which==='species') catalogSpeciesOpen=!catalogSpeciesOpen;
  else if(which==='brand') catalogBrandOpen=!catalogBrandOpen;
  render();
}

function catalogFilterAsideHTML(products,filters){
  var cats=getAllCategories().filter(function(c){return filters.category===c||catCount(products,c)>0});
  var catLimit=catalogShowAllCats?cats.length:CATALOG_INITIAL_CATS;
  var visibleCats=cats.slice(0,catLimit);
  var catHtml=visibleCats.map(function(c){return '<button onclick="toggleCategory(\''+c+'\')" '+
    'class="w-full text-left px-3 py-2 rounded-lg text-sm transition-all '+(filters.category===c?'bg-green-100 text-green-800 font-semibold':'text-gray-600 hover:bg-green-50 hover:text-green-700')+'">'+
    '<i class="fas '+(iconForCat(c))+' mr-2 text-green-400"></i>'+c+
    ' <span class="float-right text-xs text-gray-400">'+catCount(products,c)+'</span>'+
  '</button>'}).join('');
  if(cats.length>CATALOG_INITIAL_CATS){
    catHtml+='<button onclick="toggleAllCategories()" class="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-green-700 hover:bg-green-50 transition-all">'+
      '<i class="fas '+(catalogShowAllCats?'fa-chevron-up':'fa-chevron-down')+' mr-2 text-green-500"></i>'+(catalogShowAllCats?'Ver Menos Categorias':'Ver Todas as Categorias')+
    '</button>';
  }

  var species=getSpeciesForCategory(filters.category);
  var speciesHtml=species.length?'<div class="mt-5 border-t border-green-100 pt-4">'+
    '<button onclick="toggleFilterSection(\'species\')" class="w-full flex items-center justify-between text-left mb-3">'+
      '<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Esp\u00e9cie Animal</span>'+
      '<i class="fas fa-chevron-'+(catalogSpeciesOpen?'up':'down')+' text-xs text-gray-400"></i>'+
    '</button>'+
    '<div class="space-y-1.5" style="display:'+(catalogSpeciesOpen?'block':'none')+'">'+
      species.map(function(s){return '<button onclick="toggleSpecies(\''+s+'\')" '+
        'class="w-full text-left px-3 py-2 rounded-lg text-sm transition-all '+(filters.species===s?'bg-green-100 text-green-800 font-semibold':'text-gray-600 hover:bg-green-50 hover:text-green-700')+'">'+
        '<i class="fas fa-paw mr-2 text-green-400"></i>'+s+
        ' <span class="float-right text-xs text-gray-400">'+speciesCount(products,s)+'</span>'+
      '</button>'}).join('')+
    '</div>'+
  '</div>':'';

  var brands=getBrandsForCategory(filters.category);
  var brandHtml=brands.length?'<div class="mt-5 border-t border-green-100 pt-4">'+
    '<button onclick="toggleFilterSection(\'brand\')" class="w-full flex items-center justify-between text-left mb-3">'+
      '<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Marca</span>'+
      '<i class="fas fa-chevron-'+(catalogBrandOpen?'up':'down')+' text-xs text-gray-400"></i>'+
    '</button>'+
    '<div class="space-y-1.5" style="display:'+(catalogBrandOpen?'block':'none')+'">'+
      brands.map(function(b){return '<button onclick="toggleBrand(\''+b+'\')" '+
        'class="w-full text-left px-3 py-2 rounded-lg text-sm transition-all '+(filters.brand===b?'bg-green-100 text-green-800 font-semibold':'text-gray-600 hover:bg-green-50 hover:text-green-700')+'">'+
        b+
        ' <span class="float-right text-xs text-gray-400">'+brandCount(products,b)+'</span>'+
      '</button>'}).join('')+
    '</div>'+
  '</div>':'';

  return '<div class="bg-white rounded-2xl shadow-sm border border-green-100 p-5 sticky top-24">'+
    '<div class="flex items-center justify-between mb-4">'+
      '<h3 class="font-bold text-gray-800">Filtros</h3>'+
      ((filters.category||filters.species||filters.brand)?'<button onclick="clearFilters()" class="text-xs text-green-600 hover:text-green-800">Limpar</button>':'')+
    '</div>'+
    '<div>'+
      '<p class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Categoria</p>'+
      '<div class="space-y-1.5">'+catHtml+'</div>'+
    '</div>'+
    speciesHtml+
    brandHtml+
  '</div>';
}
function catCount(products,c){
  if(!catalogUsingAnyFilter()){
    const meta=DB.productsMeta();
    return (meta.cats&&meta.cats[c])||0;
  }
  return products.filter(function(p){return p.category===c}).length;
}
function speciesCount(products,s){
  const f=DB.filters();
  if(!catalogUsingAnyFilter()){
    const meta=DB.productsMeta();
    return (meta.species&&meta.species[s])||0;
  }
  const base=f.category?products.filter(function(p){return p.category===f.category}):products;
  return base.filter(function(p){return p.species===s}).length;
}
function brandCount(products,b){
  const f=DB.filters();
  if(!catalogUsingAnyFilter()){
    const meta=DB.productsMeta();
    return (meta.brands&&meta.brands[b])||0;
  }
  const base=f.category?products.filter(function(p){return p.category===f.category}):products;
  return base.filter(function(p){return p.brand===b}).length;
}
function resultCount(filtered){
  if(!catalogUsingAnyFilter()){
    const meta=DB.productsMeta();
    return (typeof meta.active==='number')?meta.active:filtered.length;
  }
  return filtered.length;
}

// Normaliza texto para busca: minusculas e sem acentos, para que "racao"
// encontre "Ração" e vice-versa. Vale tanto para o texto dos produtos quanto
// para os termos digitados pelo usuario.
function foldSearchText(value){
  var s=String(value==null?'':value).toLowerCase();
  return s.normalize?s.normalize('NFD').replace(/[\u0300-\u036f]/g,''):s;
}

// Divide a busca em termos independentes: "racao filhote" vira
// ["racao","filhote"]. A ordem nao importa e cada termo precisa estar no
// MESMO produto (nome, descricao, categoria, marca etc.). Pontuacao tambem
// separa termos ("racao, filhote").
function searchTermsOf(query){
  var parts=foldSearchText(query).split(/[^a-z0-9]+/);
  var terms=[];
  for(var i=0;i<parts.length;i++){
    var term=parts[i];
    if(term&&terms.indexOf(term)<0) terms.push(term);
  }
  return terms;
}

// Variacoes simples de plural/singular do termo digitado. Sem isso, "racao"
// nao encontraria "Rações" e "cao" nao encontraria "Cães".
var _searchTermVariantsCache=Object.create(null);
function searchTermVariants(term){
  var cached=_searchTermVariantsCache[term];
  if(cached) return cached;
  var out=[term];
  function add(v){ if(v&&v.length>=2&&out.indexOf(v)<0) out.push(v); }
  if(term.length>3){
    if(/[aeiou]s$/.test(term)) add(term.slice(0,-1));
    if(/oes$/.test(term)) add(term.slice(0,-3)+'ao');
    if(/aes$/.test(term)) add(term.slice(0,-3)+'ao');
    if(/aos$/.test(term)) add(term.slice(0,-3)+'ao');
    if(/ao$/.test(term)){ add(term.slice(0,-2)+'oes'); add(term.slice(0,-2)+'aes'); }
    if(/ais$/.test(term)) add(term.slice(0,-3)+'al');
    if(/eis$/.test(term)) add(term.slice(0,-3)+'el');
    if(/ois$/.test(term)) add(term.slice(0,-3)+'ol');
    if(/ns$/.test(term)) add(term.slice(0,-2)+'m');
    if(/l$/.test(term)) add(term.slice(0,-1)+'is');
    if(/m$/.test(term)) add(term.slice(0,-1)+'ns');
  }
  _searchTermVariantsCache[term]=out;
  return out;
}

// Verdadeiro quando o termo aparece INICIANDO uma palavra. Isso impede que
// "racao" case dentro de "administracao" ou "preparacao" - causa de produtos
// sem relacao nenhuma aparecerem na busca. O prefixo continua valendo para
// a busca ir encontrando enquanto o usuario digita ("rac" -> "racao").
function searchTextHasTermStart(text,term){
  var from=0,idx;
  while((idx=text.indexOf(term,from))>=0){
    if(idx===0||!/[a-z0-9]/.test(text.charAt(idx-1))) return true;
    from=idx+1;
  }
  return false;
}
function searchTextHasTerm(text,term){
  var variants=searchTermVariants(term);
  for(var i=0;i<variants.length;i++){
    if(searchTextHasTermStart(text,variants[i])) return true;
  }
  return false;
}

// Texto de busca pre-computado por produto (WeakMap): evita remontar a
// "haystack" de 12 mil produtos a cada tecla digitada ou filtro aplicado.
// O objeto do produto e a chave: quando um produto e substituido (delta/edicao),
// o novo objeto recalcula sozinho; produtos removidos sao coletados pelo GC.
var _productSearchText=new WeakMap();
function searchTextOf(p){
  if(!p) return '';
  var cached=_productSearchText.get(p);
  if(cached!==undefined) return cached;
  var raw=[p.name,p.description,p.category,p.brand,p.species,p.sku,(p.tags||[]).join(' '),(p.tagsText||'')].join(' ');
  // Separa palavras compostas (BR4Dogs -> BR4 Dogs, CassPads -> Cass Pads)
  // para que buscas como "dog" ou "pads" tambem encontrem marcas escritas
  // sem espaco. O texto original continua no indice.
  var expanded=raw.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/([0-9])([A-Za-z])/g,'$1 $2');
  var t=foldSearchText(raw+' '+expanded);
  _productSearchText.set(p,t);
  return t;
}

// Verdadeiro quando TODOS os termos aparecem no MESMO produto, em qualquer
// posicao/ordem, sempre no inicio de alguma palavra (ou como prefixo dela).
// Ex.: "racao filhote" so traz produtos que tenham racao E filhote; nao
// mistura o universo de racao com o universo de filhote.
function productMatchesSearch(p,terms){
  if(!terms||!terms.length) return true;
  var text=searchTextOf(p);
  for(var i=0;i<terms.length;i++){
    if(!searchTextHasTerm(text,terms[i])) return false;
  }
  return true;
}

// Contagem REAL de visualizacoes por produto, derivada dos eventos de
// analytics (product_view) registrados em trackEvent(). O campo "views" nos
// documentos do catalogo normalmente nao existe (as regras publicas do
// Firestore bloqueiam escrita nos produtos), entao o Firestore nao consegue
// ordenar por ele. Os eventos sao a fonte confiavel para o ranking.
// O mapa e memoizado: reconstrui-lo (varrendo ate 10 mil eventos) a cada lote
// de produtos carregado era um dos maiores custos da ordenacao "Mais vistos".
var _viewCountsCache=null;
var _viewCountsVersion=0;
function invalidateViewCountsCache(){ _viewCountsCache=null; _viewCountsVersion++; }
function productViewCounts(){
  if(_viewCountsCache) return _viewCountsCache;
  var map={};
  var resetAt=0;
  try{ resetAt=DB.viewsResetAt()||0; }catch(e){}
  try{
    var ev=DB.events();
    if(Array.isArray(ev)){
      ev.forEach(function(e){
        if(e&&e.type==='product_view'&&e.productId){
          // Depois de um reset por marco, eventos anteriores a ele continuam
          // guardados (historico intacto), mas nao entram mais no ranking.
          if(resetAt&&(Number(e.ts)||0)<resetAt) return;
          map[e.productId]=(map[e.productId]||0)+1;
        }
      });
    }
  }catch(e){}
  _viewCountsCache=map;
  return map;
}
function productViewScore(p,counts,viewsResetAt){
  if(!p||!p.id) return 0;
  var fromEvents=(counts&&counts[p.id])||0;
  var resetAt=viewsResetAt;
  if(resetAt===undefined){
    try{ resetAt=DB.viewsResetAt()||0; }catch(e){ resetAt=0; }
  }
  // O campo "views" e legado e pode ter valores antigos (ou copia congelada no
  // products_index). Com um marco de reset ativo, somente os eventos novos
  // valem, tanto para o ranking do catalogo quanto para a vitrine inicial.
  if(resetAt) return fromEvents;
  var fromField=Number(p.views)||0;
  return fromEvents>fromField?fromEvents:fromField;
}

// Cache do ultimo resultado filtrado/ordenado. Invalidado quando os filtros
// mudam, quando o catalogo muda (DB.productsVersion) ou quando a contagem de
// visualizacoes muda (invalidateViewCountsCache). Dentro de uma mesma
// atualizacao de tela, evita recalcular copia+filtro+ordenacao de 12 mil
// produtos mais de uma vez.
var _filteredCache=null;
var _filteredCacheKey='';
function getFilteredProducts(force){
  const filters=DB.filters();
  const key=JSON.stringify(filters)+'|v'+DB.productsVersion()+'|c'+_viewCountsVersion;
  if(!force&&_filteredCache&&_filteredCacheKey===key) return _filteredCache;
  const products=DB.products().filter(function(p){return p.active});
  let filtered=products;
  if(filters.category) filtered=filtered.filter(function(p){return p.category===filters.category});
  else if(State.categorySlug) filtered=filtered.filter(function(p){return p&&slugify(p.category)===State.categorySlug});
  if(filters.species) filtered=filtered.filter(function(p){return p.species===filters.species});
  if(filters.brand) filtered=filtered.filter(function(p){return p.brand===filters.brand});
  if(filters.search){
    const terms=searchTermsOf(filters.search);
    filtered=filtered.filter(function(p){return productMatchesSearch(p,terms)});
  }
  // Padrao: MAIS VISUALIZADOS. Usa a contagem real dos eventos product_view
  // (campo "views" como fallback), com desempate alfabetico. Quando nao ha
  // nenhuma visualizacao registrada, cai para a ordem alfabetica.
  if(filters.sort==='rating') filtered.sort(function(a,b){return b.rating-a.rating});
  else if(filters.sort==='newest') filtered.sort(function(a,b){return new Date(b.createdAt)-new Date(a.createdAt)});
  else if(filters.sort==='featured') filtered.sort(function(a,b){return(b.featured?1:0)-(a.featured?1:0)});
  else if(filters.sort==='views'){
    var counts=productViewCounts();
    var viewsResetAt=0;
    try{ viewsResetAt=DB.viewsResetAt()||0; }catch(e){}
    filtered.sort(function(a,b){var d=productViewScore(b,counts,viewsResetAt)-productViewScore(a,counts,viewsResetAt);return d!==0?d:compareByName(a,b)});
  }
  else filtered.sort(compareByName);
  _filteredCache=filtered;
  _filteredCacheKey=key;
  return filtered;
}

// Enquanto o catalogo ainda esta chegando (ou o boot nem comecou), a grade
// mostra a logo Agrovel em carregamento. A mensagem "Nenhum produto
// encontrado" so aparece depois que a carga termina de verdade.
function catalogIsBooting(){
  if(DB.loadError()) return false;
  return DB.isLoading()||!DB.productsComplete();
}

// O aviso de carregamento vive apenas abaixo da logo animada; o contador do
// topo fica vazio enquanto a carga nao termina (nada de texto duplicado).
function catalogCountTextHTML(filtered){
  if(filtered.length===0&&catalogIsBooting()) return '';
  return catalogResultsCountHTML(filtered);
}

// True somente quando a carga passou de CATALOG_LOADER_DELAY_MS sem entregar
// produto algum: e o gatilho para exibir a logo animada pelo menor tempo
// possivel (cargas rapidas nunca chegam a mostrar o loader).
function catalogLoaderDue(){
  return catalogIsBooting()&&(Date.now()-_catalogBootStartTs)>=CATALOG_LOADER_DELAY_MS;
}

function loadingCatalogLogoHTML(){
  return '<div id="catalog-loading-logo" class="text-center py-20 fade-in">'+
    '<div class="catalog-loader">'+
      '<span class="catalog-loader-ring"></span>'+
      '<img src="img/logo.webp" alt="Agrovel" class="catalog-loader-logo" width="140" height="74">'+
    '</div>'+
    '<p class="text-green-700 font-medium mt-5">Carregando produtos do cat&aacute;logo...</p>'+
    '<div class="w-48 h-1.5 bg-green-100 rounded-full overflow-hidden mx-auto mt-3"><div class="progress-bar-indeterminate relative h-full bg-green-500 rounded-full"></div></div>'+
  '</div>';
}

function catalogProgressHTML(filtered){
  const n=resultCount(filtered);
  if(n===0) return '';
  const loaded=DB.products().length;
  if(loaded>=n) return '';
  const pct=Math.min(100,Math.round((loaded/n)*100));
  return '<span style="display:inline-flex;align-items:center;gap:10px;margin-left:8px">'+
    '<span style="display:inline-block;width:120px;height:8px;background:#e5e7eb;border-radius:99px;overflow:hidden;vertical-align:middle">'+
      '<span style="display:block;height:100%;width:'+pct+'%;background:linear-gradient(90deg,#22c55e,#34d399);border-radius:99px;transition:width 0.7s ease-out"></span>'+
    '</span>'+
    '<span style="font-size:11px;font-weight:700;color:#15803d;white-space:nowrap">'+loaded+' / '+n+' &middot; '+pct+'%</span>'+
  '</span>';
}

function catalogResultsCountHTML(filtered){
  const n=resultCount(filtered);
  return '<strong class="text-gray-800">'+n+'</strong> produto'+(n!==1?'s':'')+' encontrado'+(n!==1?'s':'')+' '+catalogProgressHTML(filtered);
}

function loadMoreWrapHTML(filtered){
  if(catalogVisibleCount>=filtered.length){
    return '<p class="text-center text-xs text-gray-400 mt-8"><i class="fas fa-check-circle text-green-500 mr-1"></i>Voce ja viu todos os '+filtered.length+' produto'+(filtered.length!==1?'s':'')+' cadastrado'+(filtered.length!==1?'s':'')+'.</p>';
  }
  return '<button onclick="loadMoreProducts()" class="catalog-load-more inline-flex items-center gap-2 bg-green-600 hover:bg-green-500 text-white font-semibold px-8 py-3 rounded-xl transition-all hover:shadow-lg">'+
    '<i class="fas fa-plus-circle"></i> Carregar mais produtos</button>'+
    '<p class="catalog-count text-xs text-gray-400 mt-3">Mostrando '+catalogVisibleCount+' de '+filtered.length+' produto'+(filtered.length!==1?'s':'')+'</p>';
}

function renderCatalogGrid(filtered){
  const shown=filtered.slice(0,catalogVisibleCount);
  let html='<div id="catalog-grid" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">'+
    shown.map(function(p){return renderProductCard(p)}).join('')+
  '</div>';
  if(catalogVisibleCount<filtered.length){
    html+='<div id="load-more-wrap" class="text-center mt-8">'+loadMoreWrapHTML(filtered)+'</div>';
  }
  return html;
}

// Assinatura do que esta desenhado na grade. Enquanto ela nao mudar, novos
// produtos chegam APENAS por insercao no fim - nenhum card ja visivel e
// remontado, entao a tela do usuario fica parada.
function catalogDomKey(list,n){
  const ids=[];
  for(let i=0;i<n&&i<list.length;i++){
    const p=list[i]||{};
    ids.push(p.id+'~'+(p.name||'')+'~'+(p.price==null?'':p.price)+'~'+(p.featured?1:0)+'~'+(p.prescription?1:0));
  }
  return ids.join('|');
}
function markCatalogGridSynced(filtered){
  const grid=document.getElementById('catalog-grid');
  window._catalogDomKey = grid ? catalogDomKey(filtered||getFilteredProducts(),grid.children.length) : '';
}

// Atualiza contadoras ("X produtos encontrados" / "Mostrando N de M") sem
// mexer nos cards.
function syncCatalogCounters(filtered){
  const count=document.getElementById('catalog-results-count');
  if(count) count.innerHTML=catalogResultsCountHTML(filtered);
  const wrap=document.getElementById('load-more-wrap');
  if(wrap){ wrap.innerHTML=loadMoreWrapHTML(filtered); return; }
  const grid=document.getElementById('catalog-grid');
  if(grid&&catalogVisibleCount<filtered.length){
    grid.insertAdjacentHTML('afterend','<div id="load-more-wrap" class="text-center mt-8">'+loadMoreWrapHTML(filtered)+'</div>');
  }
}

// Anexa em segundo plano os produtos que terminaram de carregar, sem
// reconstruir a grade. O caminho rapido so acrescenta cards no fim (quando a
// ordem visivel nao mudou). Quando a ordem muda (ex.: ordem por visualizacoes
// com novos produtos entrando no meio), refaz a grade por RECONCILIACAO
// diferencial: os cards ja desenhados sao reaproveitados e apenas movidos,
// entao imagens nao recarregam e a tela nao pisca.
function syncCatalogGrid(filtered){
  try{
    const grid=document.getElementById('catalog-grid');
    if(!grid) return false;
    if(!filtered||!filtered.length) return false;
    const target=Math.min(catalogVisibleCount,filtered.length);
    const have=grid.children.length;
    // Caminho rapido: lista visivel intacta, apenas anexa o que falta.
    if(have<=target&&catalogDomKey(filtered,have)===window._catalogDomKey){
      if(have<target){
        grid.insertAdjacentHTML('beforeend',filtered.slice(have,target).map(function(p){return renderProductCard(p)}).join(''));
        window._catalogDomKey=catalogDomKey(filtered,target);
      }
      syncCatalogCounters(filtered);
      return true;
    }
    // Reconciliacao diferencial: reaproveita os cards existentes por id.
    reconcileCatalogGrid(grid,filtered.slice(0,target));
    window._catalogDomKey=catalogDomKey(filtered,target);
    syncCatalogCounters(filtered);
    return true;
  }catch(e){ return false; }
}

// Monta a grade desejada reaproveitando os elementos ja na tela (chave por
// data-pid). Elementos que continuam aparecendo apenas sao movidos de lugar;
// so cria card novo para produto que ainda nao estava visivel.
function reconcileCatalogGrid(grid,shown){
  const existing={};
  while(grid.firstChild){
    const el=grid.firstChild;
    const id=el.getAttribute?el.getAttribute('data-pid'):null;
    grid.removeChild(el);
    if(id&&!existing[id]) existing[id]=el;
  }
  const frag=document.createDocumentFragment();
  shown.forEach(function(p){
    let el=existing[p.id];
    if(el) delete existing[p.id];
    else{
      const tmp=document.createElement('div');
      tmp.innerHTML=renderProductCard(p);
      el=tmp.firstElementChild;
    }
    if(el) frag.appendChild(el);
  });
  grid.appendChild(frag);
}

function loadMoreProducts(){
  if(window._catalogLoadingMore)return;
  window._catalogLoadingMore=true;
  const filtered=getFilteredProducts();
  const prev=catalogVisibleCount;
  catalogVisibleCount=Math.min(catalogVisibleCount+CATALOG_PAGE_SIZE,filtered.length);
  const grid=document.getElementById('catalog-grid');
  if(grid&&prev<filtered.length){
    grid.insertAdjacentHTML('beforeend',filtered.slice(prev,catalogVisibleCount).map(function(p){return renderProductCard(p)}).join(''));
  }
  const wrap=document.getElementById('load-more-wrap');
  if(wrap) wrap.innerHTML=loadMoreWrapHTML(filtered);
  markCatalogGridSynced(filtered);
  window._catalogLoadingMore=false;
}

var _productsGrewPending=false;
var _productRenderPending=false;
var _deferredProductsStarted=false;

// Disparado ao fechar o popup (ou quando nao ha popup): garante que a FASE 3
// rode. Normalmente a FASE 3 ja foi iniciada de imediato na abertura, entao
// aqui costuma ser no-op; e o fallback de seguranca.
function startDeferredProductsLoad(){
  if(_deferredProductsStarted) return;
  _deferredProductsStarted=true;
  try{ DB._startCatalog(); }catch(e){}
}

// Cabecalho da "sessao" inicial enquanto a grade mostra os mais visualizados e
// o restante do catalogo ainda esta chegando.
function catalogSeedHeaderHTML(){
  if(DB.catalogSeedMode()!=='views'||DB.productsComplete()) return '';
  if((DB.filters()||{}).sort!=='views') return '';
  if(!(DB.topViewedProducts()||[]).length) return '';
  return '<div id="catalog-seed-header" class="flex flex-wrap items-center justify-between gap-2 mb-5">'+
    '<h2 class="text-lg md:text-2xl font-bold text-gray-800"><i class="fas fa-fire text-amber-500 mr-2"></i>Mais visualizados</h2>'+
  '</div>';
}

// Atualiza SOMENTE o carrossel de destaques/highlights quando os itens mudam,
// sem remontar a grade nem a pagina. Usado quando destaques, campanhas
// (highlights) ou lotes novos do catalogo chegam depois do primeiro render.
function refreshCatalogCarousel(){
  var cw=document.getElementById('catalog-carousel-wrap');
  if(!cw||cw.style.display==='none') return;
  var items=getCarouselHighlights();
  if(items.length!==cw.querySelectorAll('.carousel-slide').length){
    cw.innerHTML=renderFeaturedCarousel(items);
    featInit();
  }
}

// Highlights (campanhas do carrossel) chegaram: renderiza por conta propria,
// sem esperar destaques, catalogo ou qualquer outro bloco.
function notifyHighlightsLoaded(){
  if(State.view==='catalog'){
    if(document.getElementById('catalog-carousel-wrap')&&window._catCatalogHadData){
      refreshCatalogCarousel();
      return;
    }
    if(document.getElementById('catalog-grid-area')) updateCatalogResults(true);
    else render();
  } else if(State.view==='blog'||State.view==='blog-post'||State.view==='admin'){
    render();
  }
}

function notifyProductsGrew(){
  if(State.view==='product'){
    var id=State.productId;
    if(!DB.products().some(function(p){return p.id===id})) return;
    if(_productRenderPending) return;
    _productRenderPending=true;
    setTimeout(function(){
      _productRenderPending=false;
      if(State.view==='product'&&State.productId===id&&DB.products().some(function(p){return p.id===id})) render();
    },0);
    return;
  }
  if(State.view==='catalog'){
    if(_productsGrewPending) return;
    _productsGrewPending=true;
    // Enquanto o catalogo chega em lotes (paginacao do Firestore), limita a
    // atualizacao da grade a ~1 por segundo: remontar filtro+ordenacao+grade a
    // cada lote de 250/500 produtos era o maior desperdicio de CPU da carga.
    // Ao terminar, notifyProductsFullyLoaded() atualiza imediatamente.
    var delay=0;
    if(!DB.productsComplete()){
      var since=Date.now()-(window._lastCatalogUpdateTs||0);
      if(since<900) delay=900-since;
    }
    setTimeout(function(){
      _productsGrewPending=false;
      if(State.view==='catalog'&&document.getElementById('catalog-grid-area')){
        window._lastCatalogUpdateTs=Date.now();
        updateCatalogResults(true);
      }
    },delay);
    return;
  }
  if(State.view==='admin'){
    if(_productsGrewPending) return;
    _productsGrewPending=true;
    setTimeout(function(){
      _productsGrewPending=false;
      if(State.view==='admin'){
        // Produtos: atualizacao incremental (append de linhas novas), sem
        // remontar a secao - evita a piscada da tela a cada lote do banco.
        if(State.adminSection==='products'){
          try{ if(!syncAdminProducts()) renderAdminSection(); }catch(e){}
        }
        else if(State.adminSection==='dashboard'||State.adminSection==='categories'||State.adminSection==='highlights'||State.adminSection==='copilot'){
          try{ renderAdminSection(); }catch(e){}
        }
        else if(State.adminSection==='bombastico'){
          try{
            if(window.Bombastico&&Bombastico.refreshProducts) Bombastico.refreshProducts();
            else renderAdminSection();
          }catch(e){}
        }
      }
    },0);
  }
}
function notifyProductsFullyLoaded(){
  if(State.view==='product'){
    if(!DB.products().some(function(p){return p.id===State.productId})) render();
  }
  else if(State.view==='catalog'&&document.getElementById('catalog-grid-area')){
    // Falhou no meio da carga (ex.: conexao caiu): remonta a tela inteira
    // para exibir o aviso com o botao "Continuar carregando" (retoma do ponto).
    if(DB.loadError()&&!DB.productsComplete()) render();
    else updateCatalogResults(true);
  }
  else if(State.view==='admin'){
    // Catalogo acabou de chegar por completo: bom momento para migrar as fotos
    // base64 dos produtos antigos para o Storage (o documento cai para ~1 KB)
    // e para criar o indice leve (se ainda nao existir). Os dois rodam em
    // paralelo, em segundo plano, e redesenham as telas dependentes quando
    // terminam. Visitantes so baixam documentos enxutos dali em diante.
    try{ DB._maybeBackfillThumbs(); }catch(e){}
    try{ DB._maybeBackfillIndex(); }catch(e){}
    if(State.adminSection==='products'){
      try{ if(!syncAdminProducts()) renderAdminSection(); }catch(e){}
    }
    else if(State.adminSection==='dashboard'||State.adminSection==='categories'||State.adminSection==='highlights'||State.adminSection==='copilot'){
      try{ renderAdminSection(); }catch(e){}
    }
    else if(State.adminSection==='bombastico'){
      try{
        if(window.Bombastico&&Bombastico.refreshProducts) Bombastico.refreshProducts();
        else renderAdminSection();
      }catch(e){}
    }
  }
}
function notifyProductsMetaLoaded(){
  if(State.view==='catalog'){
    var aside=document.getElementById('catalog-filters-aside');
    var grid=document.getElementById('catalog-grid');
    if(aside&&grid){
      // Chegou o total de produtos: muda apenas os numeros (total e contagem
      // por categoria/especie/marca). Atualiza os textos e o menu lateral sem
      // remontar os cards que o usuario ja esta olhando.
      try{
        var filters=DB.filters();
        aside.innerHTML=catalogFilterAsideHTML(DB.products().filter(function(p){return p.active}),filters);
        syncCatalogCounters(getFilteredProducts());
      }catch(e){}
    } else {
      render();
    }
  }
  else if(State.view==='admin'){
    if(State.adminSection==='products'){
      try{ if(!syncAdminProducts()) renderAdminSection(); }catch(e){}
    }
    else if(State.adminSection==='dashboard'||State.adminSection==='categories'||State.adminSection==='highlights'||State.adminSection==='copilot'){
      try{ renderAdminSection(); }catch(e){}
    }
    else if(State.adminSection==='bombastico'){
      try{
        if(window.Bombastico&&Bombastico.refreshProducts) Bombastico.refreshProducts();
        else renderAdminSection();
      }catch(e){}
    }
  }
}

// Chips dos filtros ativos (categoria/especie/marca). A busca nao entra como
// chip: o texto pesquisado fica visivel no campo do cabecalho.
function catalogActiveChipsHTML(filters){
  return (filters.category?'<span class="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1.5"><i class="fas fa-tag text-xs"></i>'+filters.category+'<button onclick="toggleCategory(\''+filters.category+'\')" class="ml-1 hover:text-green-900">&times;</button></span>':'')+
    (filters.species?'<span class="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1.5"><i class="fas fa-paw text-xs"></i>'+filters.species+'<button onclick="toggleSpecies(\''+filters.species+'\')" class="ml-1 hover:text-green-900">&times;</button></span>':'')+
    (filters.brand?'<span class="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1.5"><i class="fas fa-tag text-xs"></i>'+filters.brand+'<button onclick="toggleBrand(\''+filters.brand+'\')" class="ml-1 hover:text-green-900">&times;</button></span>':'');
}

// Converte a rota /categoria/slug/ no nome real da categoria assim que o
// catalogo/categorias chegam do Firestore.
function syncCategorySlugFilter(){
  if(!State.categorySlug) return;
  var cat=resolveCategorySlug(State.categorySlug);
  if(!cat) return;
  var f=DB.filters();
  if(f.category!==cat){ f.category=cat; DB.setFilters(f); }
  State.categorySlug=null;
}

function renderCatalog(){
  syncCategorySlugFilter();
  const filters=DB.filters();
  const products=DB.products().filter(function(p){return p.active});
  if(products.length) window._catCatalogHadData=true;
  const filtered=getFilteredProducts();
  resetCatalogPagination();

  const featured=getCarouselHighlights();
  const chips=catalogActiveChipsHTML(filters);

  return'<div>'+
  (DB.loadError()&&(!products.length||!DB.productsComplete())?'<div class="max-w-7xl mx-auto px-4 pt-6">'+
    '<div class="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">'+
      '<div class="flex-1"><strong><i class="fas fa-exclamation-triangle mr-1"></i> '+(products.length?'Conex&atilde;o interrompida durante o carregamento do cat&aacute;logo.':'Ca&aacute;logo temporariamente indispon&iacute;vel.')+'</strong> '+(products.length?'Voc&ecirc; pode continuar de onde parou.':'N&atilde;o foi poss&iacute;vel carregar os produtos cadastrados.')+' Verifique sua conex&atilde;o e tente novamente.</div>'+
      '<button id="catalog-retry-btn" onclick="retryCatalogLoad()" class="shrink-0 bg-amber-600 hover:bg-amber-700 text-white font-semibold px-4 py-2 rounded-xl transition-colors">'+(products.length?'Continuar carregando':'Tentar novamente')+'</button>'+
    '</div>'+
  '</div>':'')+
  '<div id="catalog-carousel-wrap" style="display:'+(filters.category||filters.search||filters.species||filters.brand?'none':'block')+'">'+renderFeaturedCarousel(featured)+'</div>'+

  '<section id="catalog-section" class="max-w-7xl mx-auto px-4 py-10">'+
    '<div class="flex flex-col lg:flex-row gap-8">'+
      '<aside id="catalog-filters-aside" class="lg:w-64 flex-shrink-0'+(filters.search?' hidden lg:block':'')+'">'+
        catalogFilterAsideHTML(products,filters)+
      '</aside>'+

      '<div class="flex-1 min-w-0">'+
        '<div class="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">'+
          '<div class="min-w-0 flex-1">'+
            '<div id="catalog-active-chips" class="items-center flex-wrap gap-2 mb-2" style="display:'+(chips?'flex':'none')+'">'+chips+'</div>'+
            '<p id="catalog-results-count" class="text-sm text-gray-500">'+catalogCountTextHTML(filtered)+'</p>'+
          '</div>'+
          '<select id="sort-select" onchange="updateSort(this.value)"'+
            ' class="px-4 py-2.5 rounded-xl border border-green-200 bg-white focus:border-green-500 outline-none cursor-pointer text-sm">'+
            '<option value="views" '+(filters.sort==='views'?'selected':'')+'>Mais visualizados</option>'+
            '<option value="alpha" '+(filters.sort==='alpha'?'selected':'')+'>Ordem Alfab&eacute;tica</option>'+
            '<option value="featured" '+(filters.sort==='featured'?'selected':'')+'>Destaques</option>'+
            '<option value="newest" '+(filters.sort==='newest'?'selected':'')+'>Mais Recentes</option>'+
          '</select>'+
        '</div>'+

        '<div id="catalog-grid-area">'+
          (filtered.length===0?(catalogLoaderDue()?loadingCatalogLogoHTML():(catalogIsBooting()?'':'<div class="text-center py-20">'+
            '<div class="text-6xl mb-4">🔍</div>'+
            '<h3 class="text-xl font-bold text-gray-600 mb-2">Nenhum produto encontrado</h3>'+
            '<p class="text-gray-400 mb-6">Tente ajustar os filtros ou a busca.</p>'+
            '<button onclick="clearFilters()" class="bg-green-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-green-700 transition-colors">Limpar Filtros</button>'+
          '</div>')):renderCatalogGrid(filtered))+
        '</div>'+
      '</div>'+
    '</div>'+
  '</section>'+

  '<section class="max-w-7xl mx-auto px-4 pb-12 md:pb-16">'+
    '<div class="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-6 md:gap-8 rounded-3xl border border-green-200 bg-white p-5 md:p-8 shadow-sm">'+
      '<div>'+ 
        '<p class="text-sm font-semibold uppercase tracking-[0.24em] text-green-600 mb-3">Atendimento especializado</p>'+ 
        '<h3 class="text-2xl font-bold text-gray-900 mb-4">Precisa de ajuda para encontrar o produto certo?</h3>'+ 
        '<p class="text-gray-600 leading-relaxed mb-6">Nossa equipe atende por WhatsApp, telefone e e-mail para orientar sobre disponibilidade, referências, categorias e condições comerciais para o seu negócio.</p>'+ 
        '<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">'+
          '<div class="rounded-2xl bg-green-50 p-4"><div class="text-xs font-semibold uppercase tracking-wide text-green-700 mb-2">WhatsApp</div><div class="text-sm text-gray-700">Resposta rápida para consultar itens e referências</div></div>'+ 
          '<div class="rounded-2xl bg-green-50 p-4"><div class="text-xs font-semibold uppercase tracking-wide text-green-700 mb-2">Telefone</div><div class="text-sm text-gray-700">(55) 99109-5001</div></div>'+ 
          '<div class="rounded-2xl bg-green-50 p-4"><div class="text-xs font-semibold uppercase tracking-wide text-green-700 mb-2">E-mail</div><div class="text-sm text-gray-700">vendas@agrovel.agr.br</div></div>'+ 
        '</div>'+ 
      '</div>'+ 
      '<form onsubmit="event.preventDefault();submitContactForm();" class="rounded-2xl border border-green-100 bg-green-50 p-5">'+ 
        '<label class="block text-sm font-semibold text-gray-700 mb-2">Seu nome</label>'+ 
        '<input id="contact-name" type="text" required class="w-full px-4 py-3 rounded-xl border border-green-200 bg-white mb-3" placeholder="Digite seu nome">'+ 
        '<label class="block text-sm font-semibold text-gray-700 mb-2">Telefone</label>'+ 
        '<input id="contact-phone" type="tel" required class="w-full px-4 py-3 rounded-xl border border-green-200 bg-white mb-3" placeholder="Digite seu telefone">'+ 
        '<label class="block text-sm font-semibold text-gray-700 mb-2">Interesse</label>'+ 
        '<input id="contact-interest" type="text" class="w-full px-4 py-3 rounded-xl border border-green-200 bg-white mb-3" placeholder="Ex.: ração, vacina, equipamento...">'+ 
        '<label class="block text-sm font-semibold text-gray-700 mb-2">Mensagem</label>'+ 
        '<textarea id="contact-message" rows="4" class="w-full px-4 py-3 rounded-xl border border-green-200 bg-white mb-4" placeholder="Descreva o que você precisa"></textarea>'+ 
        '<button type="submit" class="w-full bg-green-600 hover:bg-green-500 text-white font-semibold px-4 py-3 rounded-xl transition-all"><i class="fab fa-whatsapp mr-2"></i>Enviar para o vendedor</button>'+ 
      '</form>'+ 
    '</div>'+ 
'</section>'+
  '</div>';
}

function updateCatalogResults(keepPage){
  var filters=DB.filters();
  var products=DB.products().filter(function(p){return p.active});
  var filtered=getFilteredProducts();
  // Primeiro carregamento apos o shell instantaneo: monta o carrossel de
  // destaques junto com os produtos re-renderizando a pagina inteira.
  if(State.view==='catalog'&&!window._catCatalogHadData&&filtered.length>0){
    window._catCatalogHadData=true;
    render();
    return;
  }
  var cw=document.getElementById('catalog-carousel-wrap');
  // Novos destaques/highlights podem ter chegado depois do primeiro render (o
  // catalogo e carregado em lotes no Firestore). Se o carrossel visivel nao
  // mostra mais todos os itens, atualiza APENAS o carrossel - re-renderizar a
  // pagina inteira aqui apagava e remontava os produtos ja visiveis, fazendo a
  // tela inteira piscar a cada lote novo.
  refreshCatalogCarousel();
  if(!keepPage) resetCatalogPagination();

  if(cw) cw.style.display=(filters.category||filters.search||filters.species||filters.brand)?'none':'block';

  // Chips de filtros ficam fora da grade (nao sao remontados junto com os
  // cards); atualiza apenas o conteudo deles.
  var chipsEl=document.getElementById('catalog-active-chips');
  if(chipsEl){
    var chipsHTML=catalogActiveChipsHTML(filters);
    if(chipsEl.innerHTML!==chipsHTML) chipsEl.innerHTML=chipsHTML;
    chipsEl.style.display=chipsHTML?'flex':'none';
  }

  // Cabecalho "Mais visualizados" da carga inicial: some sozinho quando o
  // catalogo termina de chegar, sem precisar remontar a area inteira.
  try{
    var seedWanted=catalogSeedHeaderHTML();
    var seedEl=document.getElementById('catalog-seed-header');
    if(seedEl&&!seedWanted) seedEl.parentNode.removeChild(seedEl);
    else if(!seedEl&&seedWanted){
      var seedAnchor=document.getElementById('catalog-grid-area');
      if(seedAnchor) seedAnchor.insertAdjacentHTML('beforebegin',seedWanted);
    }
  }catch(e){}

  var aside=document.getElementById('catalog-filters-aside');
  if(aside) aside.classList.toggle('hidden',!!(filters.search));
  if(aside) aside.classList.toggle('lg:block',!!(filters.search));
  if(aside&&filters.category) aside.innerHTML=catalogFilterAsideHTML(products,filters);

  // Lote novo chegou em segundo plano: se ele so acrescenta no fim da lista
  // (ordem alfabetica intacta), anexa os cards e atualiza os contadores sem
  // remontar a grade - os cards ja na tela nao piscam nem mudam de lugar.
  if(syncCatalogGrid(filtered)) return;

  var existingCount=document.getElementById('catalog-results-count');
  if(existingCount){
    existingCount.innerHTML=catalogCountTextHTML(filtered);
  }
  var html=(filtered.length===0?(catalogLoaderDue()?loadingCatalogLogoHTML():(catalogIsBooting()?'':'<div class="text-center py-20">'+
    '<div class="text-6xl mb-4">🔍</div>'+
    '<h3 class="text-xl font-bold text-gray-600 mb-2">Nenhum produto encontrado</h3>'+
    '<p class="text-gray-400 mb-6">Tente ajustar os filtros ou a busca.</p>'+
    '<button onclick="clearFilters()" class="bg-green-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-green-700 transition-colors">Limpar Filtros</button>'+
  '</div>')):renderCatalogGrid(filtered));

  var area=document.getElementById('catalog-grid-area');
  if(area){
    // Loader da logo ja na tela: nao remonta a area a cada lote que ainda nao
    // trouxe produto visivel (remontar reiniciava a animacao e piscava).
    var keepLoader=filtered.length===0&&catalogIsBooting()&&document.getElementById('catalog-loading-logo');
    if(!keepLoader) area.innerHTML=html;
  }
  markCatalogGridSynced(filtered);
}

function renderProductCard(p){
  var href=productHref(p);
  return'<a href="'+href+'" data-pid="'+p.id+'" title="'+esc(p.name)+'" class="block bg-white rounded-2xl shadow-sm border border-green-100 overflow-hidden hover:shadow-md hover:-translate-y-1 transition-all cursor-pointer group">'+
    '<div class="relative overflow-hidden h-52 bg-white">'+
      productCardImgHTML(p)+
      (p.featured?'<div class="absolute top-3 right-3 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-lg"><i class="fas fa-star mr-1"></i>Destaque</div>':'')+
      (p.prescription?'<div class="absolute bottom-3 right-3 bg-amber-500/90 text-white text-xs font-bold px-2 py-1 rounded-lg"><i class="fas fa-prescription mr-1"></i>Receita</div>':'')+
      '<div class="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">'+
        '<span role="button" tabindex="0" onclick="event.preventDefault();event.stopPropagation();orderWhatsApp(\''+p.id+'\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();event.stopPropagation();orderWhatsApp(\''+p.id+'\')}" class="bg-green-600 hover:bg-green-500 text-white px-4 py-3 rounded-xl font-semibold shadow-lg transition-all"><i class="fab fa-whatsapp mr-2"></i>Consultar</span>'+
      '</div>'+
    '</div>'+
    '<div class="p-4">'+
      '<div class="flex items-center justify-between mb-1">'+
        '<span class="text-xs text-green-600 font-semibold uppercase tracking-wide">'+p.category+'</span>'+
        (p.brand?'<span class="text-xs text-gray-400">'+p.brand+'</span>':'')+
      '</div>'+
      '<h3 class="font-semibold text-gray-800 text-sm leading-tight line-clamp-2 mb-2 group-hover:text-green-700 transition-colors">'+p.name+'</h3>'+
      (p.species?'<div class="flex items-center gap-1 mb-2"><span class="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full"><i class="fas fa-paw mr-0.5"></i>'+p.species+'</span></div>':'')+
      '<div class="flex items-center justify-between">'+
        '<div>'+
          '<div class="text-sm font-semibold text-amber-600">Consulte por WhatsApp</div>'+
          '<div class="text-xs text-gray-500">Ref. '+p.sku+'</div>'+
        '</div>'+
        '<span role="button" tabindex="0" onclick="event.preventDefault();event.stopPropagation();orderWhatsApp(\''+p.id+'\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();event.stopPropagation();orderWhatsApp(\''+p.id+'\')}" class="bg-green-100 hover:bg-green-500 text-green-700 hover:text-white px-3 py-2 rounded-xl transition-all font-medium text-sm">'+
          '<i class="fab fa-whatsapp"></i>'+
        '</span>'+
      '</div>'+
    '</div>'+
  '</a>';
}

// ============================================================
// BUSCA GLOBAL (campo sempre visivel no cabecalho)
// Digitar mostra sugestoes; Enter (sem sugestao destacada) abre o
// catalogo ja filtrado; Esc fecha e sai do campo. Funciona de
// qualquer tela do site, inclusive blog, sobre e detalhe do produto.
// ============================================================

// Sugestoes: usa o texto pre-computado por produto (searchTextOf) e para na 8a
// ocorrencia, em vez de filtrar os 12 mil produtos a cada tecla. Os termos sao
// independentes: todos precisam aparecer, em qualquer ordem.
function searchAutocompleteMatches(term){
  const terms=searchTermsOf(term);
  const products=DB.products();
  const matches=[];
  for(let i=0;i<products.length&&matches.length<8;i++){
    const p=products[i];
    if(!p||!p.active) continue;
    if(productMatchesSearch(p,terms)) matches.push(p);
  }
  return matches;
}

function searchAutocompleteHTML(matches,term){
  return matches.map(function(p){
    return '<button type="button" onclick="selectAutocompleteProduct(\''+p.id+'\')" '+
      'class="w-full px-4 py-3 text-left hover:bg-green-50 transition-colors flex items-center gap-3 border-t border-green-100">'+
      '<div class="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center overflow-hidden flex-shrink-0">'+
        (p.images&&p.images[0]?'<img src="'+((p.thumbs&&p.thumbs[0])?p.thumbs[0]:p.images[0])+'" alt="" class="w-full h-full object-cover">':'<i class="fas fa-box text-green-400 text-xl"></i>')+
      '</div>'+
      '<div class="flex-1 min-w-0">'+
        '<div class="font-medium text-gray-800 truncate">'+highlightMatch(p.name,term)+'</div>'+
        '<div class="text-xs text-gray-500 flex items-center gap-2 mt-0.5">'+
          '<span class="bg-green-100 text-green-700 px-2 py-0.5 rounded-full">'+p.category+'</span>'+
          (p.brand?'<span class="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">'+p.brand+'</span>':'')+
          (p.species?'<span class="bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full"><i class="fas fa-paw mr-0.5"></i>'+p.species+'</span>':'')+
        '</div>'+
      '</div>'+
      '<i class="fas fa-chevron-right text-gray-300 text-sm"></i>'+
    '</button>';
  }).join('')+
  '<button type="button" onclick="globalSearchSubmit()" class="w-full px-4 py-3 text-left hover:bg-green-50 transition-colors flex items-center gap-3 border-t border-green-100 gs-all-results"><i class="fas fa-list-ul"></i> Ver todos os resultados</button>';
}

function showSearchAutocomplete(val){
  const input=document.getElementById('global-search-input');
  const dropdown=document.getElementById('global-search-autocomplete');
  if(!input||!dropdown) return;

  const term=val.trim();
  if(term.length<2){
    hideSearchAutocomplete();
    return;
  }

  const matches=searchAutocompleteMatches(term);
  dropdown.innerHTML=matches.length
    ? searchAutocompleteHTML(matches,term)
    : '<div class="gs-no-results">Nenhum produto encontrado para &ldquo;'+esc(val.trim())+'&rdquo;.</div>'+
      '<button type="button" onclick="globalSearchSubmit()" class="w-full px-4 py-3 text-left hover:bg-green-50 transition-colors flex items-center gap-3 border-t border-green-100 gs-all-results"><i class="fas fa-list-ul"></i> Ver todos os resultados</button>';

  dropdown.classList.remove('hidden');
}

function hideSearchAutocomplete(){
  const dropdown=document.getElementById('global-search-autocomplete');
  if(dropdown) dropdown.classList.add('hidden');
}

// Destaca no nome do produto todos os termos digitados, sem exigir que
// estejam juntos e ignorando acentos/maiusculas.
function highlightMatch(text,query){
  const source=String(text==null?'':text);
  const terms=searchTermsOf(query);
  if(!terms.length) return source;
  let folded='';
  const map=[];
  for(let i=0;i<source.length;i++){
    const piece=foldSearchText(source.charAt(i));
    for(let j=0;j<piece.length;j++){folded+=piece.charAt(j);map.push(i);}
  }
  const ranges=[];
  terms.forEach(function(term){
    let from=0,idx;
    while((idx=folded.indexOf(term,from))>=0){
      ranges.push([map[idx],map[idx+term.length-1]+1]);
      from=idx+term.length;
    }
  });
  if(!ranges.length) return source;
  ranges.sort(function(a,b){return a[0]-b[0]||b[1]-a[1]});
  const merged=[];
  ranges.forEach(function(r){
    const last=merged[merged.length-1];
    if(last&&r[0]<=last[1]){
      if(r[1]>last[1]) last[1]=r[1];
    }else{
      merged.push([r[0],r[1]]);
    }
  });
  let html='',pos=0;
  merged.forEach(function(r){
    html+=source.slice(pos,r[0])+'<mark class="bg-amber-200 text-amber-900">'+source.slice(r[0],r[1])+'</mark>';
    pos=r[1];
  });
  return html+source.slice(pos);
}

function selectAutocompleteProduct(pid){
  const p=DB.products().find(function(x){return x.id===pid});
  if(!p) return;
  hideSearchAutocomplete();
  const input=document.getElementById('global-search-input');
  if(input) input.blur();
  setTimeout(function(){
    navigate('product',{productId:pid});
  },50);
}

// Navegacao por teclado nas sugestoes (setas/Enter).
function searchAutocompleteKeydown(e,dropdown){
  if(!dropdown||dropdown.classList.contains('hidden')) return false;
  const items=dropdown.querySelectorAll('button');
  if(!items.length) return false;
  const active=dropdown.querySelector('button:focus');
  let index=active?Array.from(items).indexOf(active):-1;
  if(e.key==='ArrowDown'){
    e.preventDefault();
    index=Math.min(index+1,items.length-1);
    items[index].focus();
    return true;
  }else if(e.key==='ArrowUp'){
    e.preventDefault();
    index=Math.max(index-1,0);
    items[index].focus();
    return true;
  }else if(e.key==='Enter'&&active){
    e.preventDefault();
    active.click();
    return true;
  }
  return false;
}

function handleGlobalSearchKeydown(e){
  if(searchAutocompleteKeydown(e,document.getElementById('global-search-autocomplete'))) return;
  if(e.key==='Enter'){
    e.preventDefault();
    globalSearchSubmit();
    return;
  }
  if(e.key==='Escape'){
    hideSearchAutocomplete();
    if(e.target&&e.target.blur) e.target.blur();
  }
}

function setGlobalSearchValue(v){
  var gi=document.getElementById('global-search-input');
  if(gi&&document.activeElement!==gi) gi.value=v||'';
  var cb=document.getElementById('global-search-clear');
  if(cb) cb.style.display=(v&&String(v).length)?'flex':'none';
}

function onGlobalSearchInput(val){
  var cb=document.getElementById('global-search-clear');
  if(cb) cb.style.display=val?'flex':'none';
  clearTimeout(window._gsact);
  if(val&&val.trim().length>=2){
    window._gsact=setTimeout(function(){ showSearchAutocomplete(val); },150);
  }else{
    hideSearchAutocomplete();
  }
}

function clearGlobalSearch(){
  var gi=document.getElementById('global-search-input');
  if(gi) gi.value='';
  var cb=document.getElementById('global-search-clear');
  if(cb) cb.style.display='none';
  hideSearchAutocomplete();
  const f=DB.filters();
  f.search='';
  DB.setFilters(f);
  if(State.view==='catalog'&&document.getElementById('catalog-grid-area')){
    try{ updateCatalogResults(); }catch(e){ render(); }
    syncNavHash();
  }
  if(gi) gi.focus();
}

function globalSearchSubmit(){
  var gi=document.getElementById('global-search-input');
  var val=((gi&&gi.value)||'').trim();
  hideSearchAutocomplete();
  if(gi) gi.blur();
  if(val&&val.length>=2) trackSearch(val);
  const f=DB.filters();
  f.search=val;
  DB.setFilters(f);
  State.categorySlug=null;
  if(State.view==='catalog'&&document.getElementById('catalog-grid-area')){
    try{ updateCatalogResults(); }catch(e){ render(); }
    window.scrollTo({top:0,behavior:'smooth'});
    syncNavHash();
  }else{
    navigate('catalog');
  }
}

document.addEventListener('click',function(e){
  const dropdown=document.getElementById('global-search-autocomplete');
  const input=document.getElementById('global-search-input');
  if(dropdown&&input&&!dropdown.contains(e.target)&&e.target!==input){
    hideSearchAutocomplete();
  }
});

function updateSort(val){const f=DB.filters();f.sort=val;DB.setFilters(f);State.categorySlug=null;syncNavHash();render()}
function toggleCategory(cat){const f=DB.filters();const next=f.category===cat?'':cat;if(next)trackEvent('filter',{kind:'category',value:cat});f.category=next;if(next){f.species='';f.brand='';catalogSpeciesOpen=true;catalogBrandOpen=true;}DB.setFilters(f);State.categorySlug=null;syncNavHash();render()}
function toggleSpecies(s){const f=DB.filters();const next=f.species===s?'':s;if(next)trackEvent('filter',{kind:'species',value:s});f.species=next;DB.setFilters(f);State.categorySlug=null;syncNavHash();render()}
function toggleBrand(b){const f=DB.filters();const next=f.brand===b?'':b;if(next)trackEvent('filter',{kind:'brand',value:b});f.brand=next;DB.setFilters(f);State.categorySlug=null;syncNavHash();render()}
function clearFilters(){resetCatalogFilterUI();DB.setFilters({category:'',species:'',brand:'',search:'',sort:'views'});State.categorySlug=null;setGlobalSearchValue('');syncNavHash();render()}
function filterCategory(cat){if(cat)trackEvent('filter',{kind:'category',value:cat});catalogShowAllCats=false;catalogSpeciesOpen=true;catalogBrandOpen=true;DB.setFilters({category:cat,species:'',brand:'',search:'',sort:'views'});State.categorySlug=cat?categorySlug(cat):null;setGlobalSearchValue('');navigate('catalog')}
function submitContactForm(){
  const name=document.getElementById('contact-name').value.trim();
  const phone=document.getElementById('contact-phone').value.trim();
  const interest=document.getElementById('contact-interest').value.trim();
  const message=document.getElementById('contact-message').value.trim();
  if(!name||!phone){showToast('Preencha seu nome e telefone','warn');return;}
  trackEvent('contact',{name:name,phone:phone,interest:interest||''});
  const body='Olá! Gostaria de receber atendimento sobre '+(interest||'produtos do catálogo')+'. Nome: '+name+'; Telefone: '+phone+'; Mensagem: '+(message||'Quero conversar com um vendedor.');
  window.open(getWhatsAppLink(body),'_blank');
}
function orderWhatsApp(pid){
  const p=DB.products().find(function(x){return x.id===pid});
  if(!p)return;
  trackEvent('whatsapp',{productId:p.id,name:p.name,brand:p.brand||'',category:p.category});
  const msg='Olá! Gostaria de consultar o produto '+p.name+' (Cód: '+p.sku+'). Pode me passar mais informações e condições?';
  window.open(getWhatsAppLink(msg),'_blank');
}

// ============================================================
// VIEW: PRODUCT DETAIL
// ============================================================
function productUrl(id){
  return sharePageUrl(productPath(id));
}

// ============================================================
// DESCRICAO DE PRODUTO
// O painel salva a descricao em texto puro. Aqui ela vira HTML
// legivel: linha em branco cria paragrafo, linhas com "-", "*",
// bullets ou "✔" viram lista, "**texto**" vira negrito e rotulos
// como "FACE BRANCA:" ganham destaque.
// ============================================================
function productDescPlain(raw){
  return String(raw==null?'':raw)
    .replace(/\r\n?/g,'\n')
    .replace(/\u00a0|\u2800/g,' ')
    .replace(/<br\s*\/?>/gi,'\n')
    .replace(/<\/(?:p|div|ul|ol|h[1-6]|blockquote)\s*>/gi,'\n\n')
    .replace(/<\/li\s*>/gi,'\n')
    .replace(/<li[^>]*>/gi,'- ')
    .replace(/<\/?(?:p|div|ul|ol|h[1-6]|blockquote|strong|b|em|i|span|a|table|thead|tbody|tr|td|th)\b[^>]*>/gi,'')
    .replace(/&nbsp;/gi,' ')
    .replace(/&amp;/gi,'&')
    .replace(/&lt;/gi,'<')
    .replace(/&gt;/gi,'>')
    .replace(/&quot;/gi,'"')
    .replace(/&#0?39;/gi,"'");
}
function productDescBullet(line){
  var s=String(line||'').replace(/^\s+/,'');
  var m=s.match(/^-(?!-)\s*(.+)$/);
  if(m) return m[1].trim();
  m=s.match(/^[•·▪●◦‣–—]\s*(.+)$/);
  if(m) return m[1].trim();
  m=s.match(/^\*\s+(.+)$/);
  if(m) return m[1].trim();
  m=s.match(/^(?:👉|🔹|🔷|🔸|🟢|➜|➥|➡\uFE0F?|→|✔\uFE0F?|✅|✓|☑\uFE0F?)\s*(.+)$/);
  if(m) return m[1].trim();
  m=s.match(/^\d{1,2}[.)]\s+(.+)$/);
  return m?m[1].trim():null;
}
function productDescInline(line){
  var out=esc(line)
    .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g,'<em>$1</em>');
  // Rotulo curto no inicio da linha: "FACE BRANCA: ..." / "Diferenciais: ..."
  out=out.replace(/^([A-ZÀ-ÖØ-Þ][^:<>\n]{0,44}?):\s+/, '<strong class="product-desc-label">$1:</strong> ');
  return out;
}
function productDescIsHeading(line){
  var raw=String(line||'').trim();
  if(/^#{1,4}\s+/.test(raw)) return true;
  var t=raw.replace(/\*\*/g,'').trim();
  if(!t||t.length>64) return false;
  return /:$/.test(t) && !/[.!?]/.test(t.slice(0,-1));
}
function productDescIsNote(line){
  var t=String(line||'').trim();
  if(/^(?:⚠\uFE0F?|🚨|❗|‼\uFE0F?)\s*\S/.test(t)) return true;
  return /^(?:aten[cç][aã]o|importante|observa[cç][aã]o|obs\.?)\s*:/i.test(t);
}
function productDescriptionHtml(raw){
  var text=productDescPlain(raw).replace(/[ \t]+$/gm,'').replace(/\n{3,}/g,'\n\n').trim();
  if(!text) return '';
  var html='';
  text.split(/\n{2,}/).forEach(function(block){
    var lines=block.split('\n').map(function(l){return l.trim()}).filter(Boolean);
    if(!lines.length) return;
    var para=[];
    function flush(){
      if(!para.length) return;
      var cls=productDescIsNote(para[0])?' class="product-desc-note"':'';
      html+='<p'+cls+'>'+para.map(productDescInline).join('<br>')+'</p>';
      para=[];
    }
    var i=0;
    while(i<lines.length){
      if(productDescBullet(lines[i])!==null){
        flush();
        var items=[];
        while(i<lines.length){
          var item=productDescBullet(lines[i]);
          if(item===null) break;
          items.push('<li>'+productDescInline(item)+'</li>');
          i++;
        }
        html+='<ul class="product-desc-list">'+items.join('')+'</ul>';
        continue;
      }
      if(productDescIsHeading(lines[i])){
        flush();
        html+='<h3 class="product-desc-heading">'+productDescInline(lines[i].replace(/^#{1,4}\s+/,''))+'</h3>';
        i++;
        continue;
      }
      para.push(lines[i]);
      i++;
    }
    flush();
  });
  return html;
}
// Resumo corrido para o carrossel de destaques e metadados.
function productDescExcerpt(raw,max){
  var text=productDescPlain(raw)
    .replace(/\*\*/g,'')
    .replace(/(?:^|\s)[-*•·▪●◦‣–—👉🔹🔷🔸🟢📌✨⚙⚠️💡🔬🧪➜➥➡→✔✅✓☑️]\s*/g,' ')
    .replace(/\s+/g,' ')
    .trim();
  return text?truncateText(text,max):'';
}
// Produtos vindos do indice leve (grade/busca) nao tem descricao/fotos extras.
// Ao abrir o detalhe, o documento completo e baixado uma unica vez e guardado
// em memoria; enquanto isso, mostra o carregador no lugar da pagina.
var _detailFullFetch={};
function renderProductDetail(id){
  const p=DB.products().find(function(x){return x.id===id});
  if(!p){
    // Link direto para um produto que ainda nao esta no indice leve: busca
    // o documento completo uma unica vez no Firestore.
    if(DB.fire.db&&!_detailFullFetch[id]&&!DB.productLoadError(id)){
      _detailFullFetch[id]=true;
      try{
        DB._loadProduct(id).then(function(){
          try{ if(State.view==='product'&&State.productId===id) render(); }catch(e){}
        });
      }catch(e){}
    }
    if(DB.productLoadError(id)||(DB.loadError()&&!DB.productsComplete())){
      return '<div class="max-w-7xl mx-auto px-4 py-24 text-center"><div class="flex flex-col items-center justify-center gap-4"><i class="fas fa-exclamation-triangle text-4xl text-amber-500"></i><p class="text-gray-600 font-medium">Não foi possível carregar o produto. Verifique sua conexão e tente novamente.</p><button onclick="retryCatalogLoad()" class="bg-green-600 hover:bg-green-500 text-white px-6 py-3 rounded-xl font-medium">Tentar novamente</button></div></div>';
    }
    if(!DB.productsComplete()) return '<div class="max-w-7xl mx-auto px-4 py-24 text-center"><div class="flex flex-col items-center justify-center gap-4"><i class="fas fa-spinner fa-spin text-4xl text-green-500"></i><p class="text-gray-500 font-medium">Carregando produto...</p></div></div>';
    return'<div class="text-center py-20"><p>Produto não encontrado</p><button onclick="navigate(\'catalog\')" class="mt-4 bg-green-600 text-white px-6 py-3 rounded-xl font-medium">Voltar</button></div>';
  }
  if(p._idx){
    if(!_detailFullFetch[id]||DB.productLoadError(id)){
      _detailFullFetch[id]=true;
      try{
        DB._loadProduct(id).then(function(ok){
          try{ if(ok&&State.view==='product'&&State.productId===id) render(); }catch(e){}
        });
      }catch(e){}
    }
    if(!DB.productLoadError(id)){
      return '<div class="max-w-7xl mx-auto px-4 py-24 text-center"><div class="flex flex-col items-center justify-center gap-4"><i class="fas fa-spinner fa-spin text-4xl text-green-500"></i><p class="text-gray-500 font-medium">Carregando produto...</p></div></div>';
    }
  }
  trackEvent('product_view',{productId:p.id,name:p.name,brand:p.brand||'',category:p.category});
  try{ DB.addProductView(p.id); }catch(e){}
  const discount=p.originalPrice?Math.round((1-p.price/p.originalPrice)*100):0;
  const related=DB.products().filter(function(x){return x.active&&x.category===p.category&&x.id!==p.id}).slice(0,4);
  const mf=focalOf(p,0);
  const descHtml=productDescriptionHtml(p.description);
  // Produto vindo do indice leve e cujo documento completo nao pode ser lido
  // (ex.: conexao caiu) nao tem "images": usa as miniaturas e, sem nenhuma,
  // mostra um marcador em vez de quebrar a pagina.
  const gallery=(Array.isArray(p.images)&&p.images.length?p.images:(Array.isArray(p.thumbs)?p.thumbs:[])).slice(0,6);
  const mainSrc=gallery[0]||'';
  return'<div class="max-w-7xl mx-auto px-4 py-6 md:py-10">'+
    '<nav class="text-xs md:text-sm text-gray-500 mb-4 md:mb-6 flex items-center gap-2 flex-wrap">'+
      (_appNavDepth>0?'<button onclick="goAppBack()" class="inline-flex items-center gap-1.5 hover:text-green-700 font-semibold"><i class="fas fa-arrow-left text-xs"></i>Voltar</button><i class="fas fa-chevron-right text-xs"></i>':'')+
      '<a href="'+appHref('')+'" class="hover:text-green-700">Inicio</a>'+
      '<i class="fas fa-chevron-right text-xs"></i>'+
      '<a href="'+categoryHref(p.category)+'" class="hover:text-green-700">'+p.category+'</a>'+
      '<i class="fas fa-chevron-right text-xs"></i>'+
      '<span class="text-gray-800 font-medium">'+p.name+'</span>'+
    '</nav>'+
    '<div class="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12 mb-12 md:mb-16">'+
      '<div>'+
        '<div class="relative rounded-2xl overflow-hidden aspect-square mb-4 bg-white">'+
          (mainSrc?'<img id="main-img" src="'+mainSrc+'" alt="'+p.name+'" style="'+(mf?'object-position:'+mf.x+'% '+mf.y+'%;':'padding:5%;')+'" class="'+(mf?'img-cover':'img-contain')+'">':'<div class="w-full h-full flex items-center justify-center bg-green-50 text-green-200"><i class="fas fa-image text-6xl"></i></div>')+
        '</div>'+
        '<div class="flex gap-3" id="main-thumbs">'+
          gallery.map(function(img,i){return '<button onclick="setMainImage(\''+p.id+'\','+i+')" class="w-20 h-20 rounded-xl overflow-hidden border-2 transition-colors bg-gray-100 '+(i===0?'border-green-500':'border-green-200')+'">'+
            thumbImg((p.thumbs&&p.thumbs[i])?p.thumbs[i]:img,p,i,'Foto '+(i+1),i>0)+
          '</button>'}).join('')+
        '</div>'+
      '</div>'+
      '<div>'+
        '<div class="flex items-center gap-2 mb-2 flex-wrap">'+
          '<span class="text-xs font-semibold text-green-600 uppercase tracking-widest bg-green-100 px-3 py-1 rounded-full">'+p.category+'</span>'+
          (p.brand?'<span class="text-xs font-semibold text-gray-600 bg-gray-100 px-3 py-1 rounded-full">'+p.brand+'</span>':'')+
          (p.featured?'<span class="text-xs font-semibold text-green-700 bg-green-200 px-3 py-1 rounded-full"><i class="fas fa-star mr-1"></i>Destaque</span>':'')+
          (p.prescription?'<span class="text-xs font-semibold text-amber-700 bg-amber-200 px-3 py-1 rounded-full"><i class="fas fa-prescription mr-1"></i>Venda sob receita</span>':'')+
        '</div>'+
        '<h1 class="text-2xl md:text-3xl font-bold text-gray-900 mb-3">'+p.name+'</h1>'+
        '<div class="rounded-2xl border border-green-200 bg-green-50 p-4 mb-6">'+
          '<p class="text-sm font-semibold text-green-700 mb-2"><i class="fab fa-whatsapp mr-2"></i>Valores e disponibilidade sob consulta</p>'+
        '</div>'+
        (descHtml?'<div class="rounded-2xl border border-green-100 bg-white p-5 md:p-6 mb-6">'+
          '<h2 class="text-base font-bold text-gray-900 mb-3"><i class="fas fa-info-circle text-green-600 mr-2"></i>Sobre o produto</h2>'+
          '<div class="product-desc">'+descHtml+'</div>'+
        '</div>':'')+
        (p.species?'<div class="flex items-center gap-2 mb-4"><i class="fas fa-paw text-green-500"></i><span class="text-sm font-medium text-gray-700">Especie: <strong>'+p.species+'</strong></span></div>':'')+
        '<div class="flex items-center gap-2 mb-6"><span class="text-sm text-gray-400">SKU: '+p.sku+'</span></div>'+
        '<div class="flex flex-wrap gap-3 mb-6">'+
          '<button onclick="orderWhatsApp(\''+p.id+'\')" class="flex-1 min-w-[220px] bg-green-600 hover:bg-green-500 text-white font-bold py-3 px-6 rounded-xl transition-all hover:shadow-lg text-lg">'+
            '<i class="fab fa-whatsapp mr-2"></i>Falar com um vendedor'+
          '</button>'+
          '<a href="https://api.whatsapp.com/send?text='+encodeURIComponent('Confira esse produto da Agrovel: '+p.name+' '+productUrl(p.id))+'" target="_blank" rel="noopener" class="flex-1 min-w-[220px] bg-white border-2 border-green-500 text-green-700 hover:bg-green-50 font-bold py-3 px-6 rounded-xl transition-all text-center text-lg">'+
            '<i class="fab fa-whatsapp mr-2"></i>Enviar esse produto por WhatsApp'+
          '</a>'+
        '</div>'+
        (p.techInfo?'<div class="bg-gray-50 border border-gray-200 rounded-xl p-4">'+
          '<h4 class="font-semibold text-gray-700 text-sm mb-2"><i class="fas fa-clipboard-list text-green-500 mr-2"></i>Ficha Tecnica</h4>'+
          '<div class="product-desc">'+productDescriptionHtml(p.techInfo)+'</div>'+
        '</div>':'')+
      '</div>'+
    '</div>'+
    (related.length?'<div><h2 class="text-lg md:text-2xl font-bold text-gray-800 mb-4 md:mb-6">Produtos Relacionados</h2><div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 md:gap-5">'+
      related.map(function(r){return renderProductCard(r)}).join('')+
    '</div></div>':'')+
  '</div>';
}
function adjustQty(d){const i=document.getElementById('qty-input');i.value=Math.max(1,+i.value+d)}
function setMainImage(id,i){
  const p=DB.products().find(function(x){return x.id===id});
  if(!p||!p.images||!p.images[i]) return;
  const src=p.images[i];
  const img=document.getElementById('main-img');
  const f=focalOf(p,i);
  if(img){
    img.src=src;
    img.style.objectPosition=f?f.x+'% '+f.y+'%':'';
    img.style.padding=f?'':'5%';
    img.className=f?'img-cover':'img-contain';
  }
  document.querySelectorAll('#main-thumbs button').forEach(function(b,k){
    b.className='w-20 h-20 rounded-xl overflow-hidden border-2 transition-colors bg-gray-100 '+(k===i?'border-green-500':'border-green-200');
  });
}
function addToCartQty(id){orderWhatsApp(id);showToast('Produto encaminhado para conversa no WhatsApp.','info')}

// ============================================================
// CART LOGIC
// ============================================================
function addToCart(pid,openSidebar){
  if(openSidebar===undefined) openSidebar=true;
  const p=DB.products().find(function(x){return x.id===pid});
  if(!p){showToast('Produto nao encontrado','error');return}
  orderWhatsApp(pid);
  showToast('Produto encaminhado para conversa no WhatsApp.','info');
}

function removeFromCart(pid){
  DB.setCart(DB.cart().filter(function(x){return x.productId!==pid}));
  renderCartBadge();renderCartSidebar();
}

function updateCartQty(pid,qty){
  const cart=DB.cart();const item=cart.find(function(x){return x.productId===pid});
  if(item){if(qty<1)removeFromCart(pid);else{item.qty=Math.min(qty,item.stock);DB.setCart(cart);renderCartSidebar();renderCartBadge();}}
}

function renderCartBadge(){
  const cart=DB.cart();
  const total=cart.reduce(function(s,x){return s+x.qty},0);
  const b=document.getElementById('cart-badge');
  if(!b)return;
  b.textContent=total;b.classList.toggle('hidden',total===0);
}

function openCart(){
  const ov=document.getElementById('overlay');
  const cs=document.getElementById('cart-sidebar');
  renderCartSidebar();
  ov.classList.remove('hidden');ov.style.opacity='0';
  setTimeout(function(){ov.style.opacity='1'},10);
  cs.classList.add('open');
}

function closeAllPanels(){
  var ov=document.getElementById('overlay');
  ov.style.opacity='0';setTimeout(function(){ov.classList.add('hidden')},300);
  document.getElementById('cart-sidebar').classList.remove('open');
  document.getElementById('copilot-panel').classList.remove('open');
  closeAdminSidebar();
  closeMobileMenu();
}

function renderCartSidebar(){
  const cart=DB.cart();
  const el=document.getElementById('cart-items');
  const footer=document.getElementById('cart-footer');
  if(cart.length===0){
    el.innerHTML='<div class="flex flex-col items-center justify-center h-full text-center py-16">'+
      '<div class="text-7xl mb-5">🛒</div>'+
      '<h3 class="text-lg font-bold text-gray-700 mb-2">Seu carrinho esta vazio</h3>'+
      '<p class="text-gray-400 text-sm mb-6">Adicione produtos incriveis!</p>'+
      '<button onclick="closeAllPanels();navigate(\'catalog\')" class="bg-green-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-green-700 transition-colors">Ver Catalogo</button>'+
    '</div>';
    footer.innerHTML='';return;
  }
  const subtotal=cart.reduce(function(s,x){return s+x.price*x.qty},0);
  const shipping=subtotal>=300?0:20;
  el.innerHTML=cart.map(function(item){return '<div class="flex gap-3 p-3 bg-green-50 rounded-xl mb-3">'+
    '<div class="w-20 h-20 rounded-lg overflow-hidden bg-white flex-shrink-0">'+cartImg(item)+'</div>'+
    '<div class="flex-1 min-w-0">'+
     '<p class="text-sm font-semibold text-gray-800 leading-tight line-clamp-2 mb-1">'+item.name+'</p>'+
     '<p class="text-green-700 font-bold text-sm">'+fmt(item.price)+'</p>'+
     '<div class="flex items-center gap-2 mt-2">'+
       '<button onclick="updateCartQty(\''+item.productId+'\','+(item.qty-1)+')" class="w-6 h-6 rounded-full bg-green-200 hover:bg-green-300 text-green-800 font-bold text-xs">&minus;</button>'+
       '<span class="text-sm font-bold w-5 text-center">'+item.qty+'</span>'+
       '<button onclick="updateCartQty(\''+item.productId+'\','+(item.qty+1)+')" class="w-6 h-6 rounded-full bg-green-200 hover:bg-green-300 text-green-800 font-bold text-xs">+</button>'+
       '<button onclick="removeFromCart(\''+item.productId+'\')" class="ml-auto text-red-400 hover:text-red-600 text-xs"><i class="fas fa-trash"></i></button>'+
     '</div>'+
    '</div>'+
  '</div>'}).join('');
  footer.innerHTML='<div class="space-y-2 mb-4 text-sm">'+
    '<div class="flex justify-between text-gray-600"><span>Subtotal</span><span>'+fmt(subtotal)+'</span></div>'+
    '<div class="flex justify-between text-gray-600"><span>Frete</span><span class="'+(shipping===0?'text-green-600 font-medium':'')+'">'+(shipping===0?'Gratis':fmt(shipping))+'</span></div>'+
    (shipping>0?'<div class="text-xs text-gray-400">Frete gratis a partir de '+fmt(300-subtotal)+' a mais</div>':'')+
    '<div class="flex justify-between font-bold text-gray-900 text-base pt-2 border-t border-green-100"><span>Total</span><span class="text-green-700">'+fmt(subtotal+shipping)+'</span></div>'+
  '</div>'+
  '<button onclick="closeAllPanels();navigate(\'checkout\')" class="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-4 rounded-xl transition-all hover:shadow-lg text-base"><i class="fas fa-lock mr-2"></i>Finalizar Pedido</button>'+
  '<button onclick="closeAllPanels()" class="w-full mt-2 text-gray-500 hover:text-gray-700 text-sm py-2 transition-colors">Continuar Comprando</button>';
}

// ============================================================
// VIEW: CART PAGE
// ============================================================
function renderCartPage(){
  const cart=DB.cart();
  const subtotal=cart.reduce(function(s,x){return s+x.price*x.qty},0);
  const shipping=subtotal>=300?0:20;
  return'<div class="max-w-4xl mx-auto px-4 py-8 md:py-10 fade-in">'+
    '<h1 class="text-2xl md:text-3xl font-bold text-gray-900 mb-6 md:mb-8"><i class="fas fa-shopping-cart text-green-500 mr-3"></i>Meu Carrinho</h1>'+
    (cart.length===0?'<div class="text-center py-16 md:py-20"><div class="text-6xl md:text-8xl mb-5">🛒</div><h3 class="text-xl md:text-2xl font-bold text-gray-600 mb-4">Carrinho vazio</h3><button onclick="navigate(\'catalog\')" class="bg-green-600 text-white px-6 md:px-8 py-3 rounded-xl font-bold hover:bg-green-700 transition-colors">Ver Catalogo</button></div>':
    '<div class="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">'+
      '<div class="lg:col-span-2 space-y-4">'+
        cart.map(function(item){return '<div class="bg-white rounded-2xl p-4 md:p-5 shadow-sm border border-green-100 flex gap-3 md:gap-5">'+
          '<a href="'+appHref(productPath(item.productId))+'" class="w-20 h-20 md:w-28 md:h-28 rounded-xl overflow-hidden bg-white flex-shrink-0">'+cartImg(item)+'</a>'+
          '<div class="flex-1">'+
            '<a href="'+appHref(productPath(item.productId))+'" class="font-semibold text-gray-800 mb-1 hover:text-green-700 block">'+item.name+'</a>'+
            '<p class="text-green-700 font-bold text-lg mb-3">'+fmt(item.price)+'</p>'+
            '<div class="flex items-center justify-between">'+
              '<div class="flex items-center gap-2">'+
                '<button onclick="updateCartQty(\''+item.productId+'\','+(item.qty-1)+')" class="w-8 h-8 rounded-full bg-green-100 hover:bg-green-200 text-green-800 font-bold transition-colors">&minus;</button>'+
                '<span class="font-bold text-gray-800 w-8 text-center">'+item.qty+'</span>'+
                '<button onclick="updateCartQty(\''+item.productId+'\','+(item.qty+1)+')" class="w-8 h-8 rounded-full bg-green-100 hover:bg-green-200 text-green-800 font-bold transition-colors">+</button>'+
              '</div>'+
              '<div class="flex items-center gap-4">'+
                '<span class="font-bold text-gray-700">'+fmt(item.price*item.qty)+'</span>'+
                '<button onclick="removeFromCart(\''+item.productId+'\');render()" class="text-red-400 hover:text-red-600 transition-colors"><i class="fas fa-trash"></i></button>'+
              '</div>'+
            '</div>'+
          '</div>'+
        '</div>'}).join('')+
      '</div>'+
      '<div class="lg:col-span-1">'+
        '<div class="bg-white rounded-2xl p-6 shadow-sm border border-green-100 sticky top-24">'+
          '<h3 class="font-bold text-gray-800 text-lg mb-4">Resumo do Pedido</h3>'+
          '<div class="space-y-3 mb-4">'+
            '<div class="flex justify-between text-gray-600"><span>Subtotal ('+cart.reduce(function(s,x){return s+x.qty},0)+' itens)</span><span>'+fmt(subtotal)+'</span></div>'+
            '<div class="flex justify-between text-gray-600"><span>Frete</span><span class="'+(shipping===0?'text-green-600 font-medium':'')+'">'+(shipping===0?'Gratis':fmt(shipping))+'</span></div>'+
            (shipping>0?'<div class="text-xs text-green-600 bg-green-50 px-3 py-2 rounded-lg">Adicione mais '+fmt(300-subtotal)+' para frete gratis!</div>':'<div class="text-xs text-green-600 bg-green-50 px-3 py-2 rounded-lg">Voce ganhou frete gratis!</div>')+
          '</div>'+
          '<div class="flex justify-between font-bold text-xl border-t border-green-100 pt-4 mb-6"><span>Total</span><span class="text-green-700">'+fmt(subtotal+shipping)+'</span></div>'+
          '<button onclick="navigate(\'checkout\')" class="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-4 rounded-xl text-lg transition-all hover:shadow-lg"><i class="fas fa-lock mr-2"></i>Finalizar Pedido</button>'+
          '<button onclick="navigate(\'catalog\')" class="w-full mt-3 text-gray-500 hover:text-green-700 text-sm py-2 transition-colors">Continuar Comprando</button>'+
        '</div>'+
      '</div>'+
    '</div>')+
  '</div>';
}

// ============================================================
// VIEW: CHECKOUT
// ============================================================
function renderCheckout(){
  const cart=DB.cart();
  if(cart.length===0){navigate('catalog');return''}
  const subtotal=cart.reduce(function(s,x){return s+x.price*x.qty},0);
  const shipping=subtotal>=300?0:20;
  return'<div class="max-w-5xl mx-auto px-4 py-8 md:py-10 fade-in">'+
    '<h1 class="text-2xl md:text-3xl font-bold text-gray-900 mb-2"><i class="fas fa-credit-card text-green-500 mr-3"></i>Finalizar Pedido</h1>'+
    '<p class="text-gray-500 mb-6 md:mb-8">Preencha seus dados para concluir a compra.</p>'+
    '<div class="grid grid-cols-1 lg:grid-cols-5 gap-6 md:gap-8">'+
      '<div class="lg:col-span-3">'+
        '<form id="checkout-form" onsubmit="placeOrder(event)" class="space-y-6">'+
          '<div class="bg-white rounded-2xl p-6 shadow-sm border border-green-100">'+
            '<h3 class="font-bold text-gray-800 mb-4 flex items-center gap-2"><i class="fas fa-user text-green-500"></i>Dados Pessoais</h3>'+
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">'+
              '<div class="col-span-2"><label class="text-sm text-gray-600 mb-1 block">Nome completo *</label>'+
                '<input name="name" required class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="Seu nome completo"></div>'+
              '<div><label class="text-sm text-gray-600 mb-1 block">E-mail *</label>'+
                '<input name="email" type="email" required class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="seu@email.com"></div>'+
              '<div><label class="text-sm text-gray-600 mb-1 block">Telefone *</label>'+
                '<input name="phone" required class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="(55) 99109-5001"></div>'+
            '</div>'+
          '</div>'+
          '<div class="bg-white rounded-2xl p-6 shadow-sm border border-green-100">'+
            '<h3 class="font-bold text-gray-800 mb-4 flex items-center gap-2"><i class="fas fa-map-marker-alt text-green-500"></i>Endereco de Entrega</h3>'+
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">'+
              '<div><label class="text-sm text-gray-600 mb-1 block">CEP *</label>'+
                '<input name="cep" required class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="00000-000"></div>'+
              '<div><label class="text-sm text-gray-600 mb-1 block">Numero *</label>'+
                '<input name="number" required class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="123"></div>'+
              '<div class="col-span-2"><label class="text-sm text-gray-600 mb-1 block">Rua *</label>'+
                '<input name="street" required class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="Rua das Flores"></div>'+
              '<div><label class="text-sm text-gray-600 mb-1 block">Cidade *</label>'+
                '<input name="city" required class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="Sao Paulo"></div>'+
              '<div><label class="text-sm text-gray-600 mb-1 block">Estado *</label>'+
                '<select name="state" required class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 outline-none bg-white cursor-pointer">'+
                  '<option value="">Selecione</option>'+
                  ['AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT','PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO'].map(function(s){return '<option>'+s+'</option>'}).join('')+
                '</select></div>'+
              '<div class="col-span-2"><label class="text-sm text-gray-600 mb-1 block">Complemento</label>'+
                '<input name="complement" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="Apto, Sitio, Chacara, etc."></div>'+
            '</div>'+
          '</div>'+
          '<div class="bg-white rounded-2xl p-6 shadow-sm border border-green-100">'+
            '<h3 class="font-bold text-gray-800 mb-4 flex items-center gap-2"><i class="fas fa-credit-card text-green-500"></i>Forma de Pagamento</h3>'+
            '<div class="grid grid-cols-3 gap-2 md:gap-3">'+
              [['pix','fa-qrcode','PIX'],['cartao','fa-credit-card','Cartao'],['boleto','fa-barcode','Boleto']].map(function(v){return '<label class="flex flex-col items-center gap-2 p-4 border-2 rounded-xl cursor-pointer has-[:checked]:border-green-500 has-[:checked]:bg-green-50 border-gray-200 hover:border-green-300 transition-colors">'+
                '<input type="radio" name="payment" value="'+v[0]+'" class="sr-only" '+(v[0]==='pix'?'checked':'')+'>'+
                '<i class="fas '+v[1]+' text-2xl text-green-500"></i>'+
                '<span class="text-sm font-medium">'+v[2]+'</span>'+
              '</label>'}).join('')+
            '</div>'+
          '</div>'+
          '<button type="submit" class="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-4 rounded-xl text-lg transition-all hover:shadow-lg">'+
            '<i class="fas fa-lock mr-2"></i>Confirmar Pedido &mdash; '+fmt(subtotal+shipping)+
          '</button>'+
        '</form>'+
      '</div>'+
      '<div class="lg:col-span-2">'+
        '<div class="bg-white rounded-2xl p-6 shadow-sm border border-green-100 sticky top-24">'+
          '<h3 class="font-bold text-gray-800 mb-4">Seu Pedido</h3>'+
          '<div class="space-y-3 mb-4">'+
            cart.map(function(item){return '<div class="flex gap-3 items-center">'+
              '<div class="w-12 h-12 rounded-lg overflow-hidden bg-white flex-shrink-0">'+cartImg(item)+'</div>'+
              '<div class="flex-1 min-w-0"><p class="text-sm font-medium text-gray-800 line-clamp-1">'+item.name+'</p><p class="text-xs text-gray-400">Qtd: '+item.qty+'</p></div>'+
              '<span class="text-sm font-bold text-gray-700">'+fmt(item.price*item.qty)+'</span>'+
            '</div>'}).join('')+
          '</div>'+
          '<div class="border-t border-green-100 pt-4 space-y-2">'+
            '<div class="flex justify-between text-sm text-gray-600"><span>Subtotal</span><span>'+fmt(subtotal)+'</span></div>'+
            '<div class="flex justify-between text-sm text-gray-600"><span>Frete</span><span class="'+(shipping===0?'text-green-600 font-medium':'')+'">'+(shipping===0?'Gratis':fmt(shipping))+'</span></div>'+
            '<div class="flex justify-between font-bold text-lg text-gray-900 pt-2"><span>Total</span><span class="text-green-700">'+fmt(subtotal+shipping)+'</span></div>'+
          '</div>'+
        '</div>'+
      '</div>'+
    '</div>'+
  '</div>';
}

var _placingOrder=false;
function placeOrder(e){
  e.preventDefault();
  if(_placingOrder) return;
  var submitBtn=e.target.querySelector('button[type="submit"]');
  if(submitBtn) submitBtn.disabled=true;
  _placingOrder=true;
  (async function(){
    // orders/customers sao carregados sob demanda. Antes de gravar o pedido,
    // garante que as listas existentes estao em memoria: o save substitui o
    // array inteiro no Firestore e, sem isso, o pedido novo apagaria os antigos.
    var dataOk=await DB._ensureData(['orders','customers']);
    if(!dataOk){
      showToast('N\u00e3o foi poss\u00edvel carregar os pedidos agora. Verifique a conex\u00e3o e tente novamente.','error');
      return;
    }
    const f=new FormData(e.target);
    const data=Object.fromEntries(f.entries());
    const cart=DB.cart();
    const subtotal=cart.reduce(function(s,x){return s+x.price*x.qty},0);
    const shipping=subtotal>=300?0:20;
    const customers=DB.customers();
    let cust=customers.find(function(c){return c.email===data.email});
    if(!cust){
      cust={id:'c'+genId(),name:data.name,email:data.email,phone:data.phone,city:data.city,state:data.state,orders:[],totalSpent:0,createdAt:new Date().toISOString()};
      customers.push(cust);
    }
    const orderId='o'+genId();
    cust.orders.push(orderId);cust.totalSpent+=subtotal+shipping;
    DB.setCustomers(customers);
    const orders=DB.orders();
    orders.unshift({
      id:orderId,customerId:cust.id,customerName:data.name,
      items:cart.map(function(x){return{productId:x.productId,name:x.name,qty:x.qty,price:x.price}}),
      subtotal,shipping,total:subtotal+shipping,
      status:'pendente',payment:data.payment,address:Object.assign({},data),
      createdAt:new Date().toISOString()
    });
    DB.setOrders(orders);
    const products=DB.products();
    cart.forEach(function(item){const p=products.find(function(x){return x.id===item.productId});if(p)p.stock=Math.max(0,p.stock-item.qty)});
    DB.setProducts(products);
    DB.setCart([]);
    renderCartBadge();
    navigate('confirmation',{orderId});
  })().catch(function(err){ console.error('FB place order',err); }).then(function(){
    _placingOrder=false;
    if(submitBtn) submitBtn.disabled=false;
  });
}

// ============================================================
// VIEW: CONFIRMATION
// ============================================================
function renderConfirmation(orderId){
  const order=DB.orders().find(function(o){return o.id===orderId});
  if(!order){
    if(!DB.dataLoaded('orders')&&!DB.dataFailed('orders')){
      DB._ensureData('orders').then(function(){
        try{ if(State.view==='confirmation') render(); }catch(e){}
      });
      return '<div class="max-w-3xl mx-auto px-4 py-24 text-center fade-in"><div class="flex flex-col items-center justify-center gap-4"><i class="fas fa-spinner fa-spin text-4xl text-green-500"></i><p class="text-gray-500 font-medium">Carregando pedido...</p></div></div>';
    }
    return'<div class="text-center py-20"><button onclick="navigate(\'catalog\')" class="bg-green-600 text-white px-6 py-3 rounded-xl font-medium">Voltar ao inicio</button></div>';
  }
  return'<div class="max-w-2xl mx-auto px-4 py-10 md:py-16 text-center fade-in">'+
    '<div class="w-20 h-20 md:w-24 md:h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 md:mb-6 text-4xl md:text-5xl">&#9989;</div>'+
    '<h1 class="text-2xl md:text-3xl font-bold text-gray-900 mb-3">Pedido Confirmado!</h1>'+
    '<p class="text-gray-500 text-base md:text-lg mb-2">Obrigado pela sua compra, <strong>'+order.customerName.split(' ')[0]+'</strong>!</p>'+
    '<p class="text-gray-400 mb-6 md:mb-8">Voce recebera um e-mail de confirmacao em breve.</p>'+
    '<div class="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-green-100 mb-6 md:mb-8 text-left">'+
      '<div class="flex items-center justify-between mb-4">'+
        '<h3 class="font-bold text-gray-800">Pedido #'+order.id.slice(-6).toUpperCase()+'</h3>'+
        statusBadge(order.status)+
      '</div>'+
      '<div class="space-y-3 mb-4">'+
        order.items.map(function(item){return '<div class="flex justify-between text-sm"><span class="text-gray-600">'+item.name+' x'+item.qty+'</span><span class="font-medium">'+fmt(item.price*item.qty)+'</span></div>'}).join('')+
      '</div>'+
      '<div class="border-t border-green-100 pt-3 flex justify-between font-bold text-lg"><span>Total Pago</span><span class="text-green-700">'+fmt(order.total)+'</span></div>'+
      '<div class="mt-3 text-sm text-gray-500 flex items-center gap-2"><i class="fas '+(order.payment==='pix'?'fa-qrcode':order.payment==='cartao'?'fa-credit-card':'fa-barcode')+' text-green-500"></i>'+
        (order.payment.charAt(0).toUpperCase()+order.payment.slice(1))+
      '</div>'+
    '</div>'+
    '<div class="flex gap-4 justify-center">'+
      '<button onclick="navigate(\'catalog\')" class="bg-green-600 hover:bg-green-500 text-white font-bold px-8 py-3 rounded-xl transition-colors">Continuar Comprando</button>'+
    '</div>'+
  '</div>';
}

// ============================================================
// VIEW: LOGIN
// ============================================================
function renderLogin(){
  return'<div class="min-h-screen flex items-center justify-center px-4 py-16 fade-in">'+
    '<div class="w-full max-w-md">'+
      '<div class="text-center mb-8">'+
        '<img src="img/logo.webp" alt="Agrovel" class="h-14 w-auto mx-auto mb-3">'+
        '<p class="text-gray-500 mt-2">Mais que Produtos, Soluções</p>'+
      '</div>'+
      '<div class="bg-white rounded-2xl shadow-sm border border-green-100 p-8">'+
        '<h1 class="text-lg font-bold text-gray-800 text-center mb-1">Área Administrativa</h1>'+
        '<p class="text-sm text-gray-500 text-center mb-6">Entre com uma conta Google autorizada pela Agrovel.</p>'+
        '<div id="login-error" class="hidden bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm mb-4"></div>'+
        '<button type="button" onclick="doGoogleLogin()" id="google-login-btn" class="w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-50 text-gray-700 font-semibold py-3.5 px-4 border border-gray-200 rounded-xl transition-all hover:shadow-md">'+
          '<svg viewBox="0 0 48 48" class="w-5 h-5" aria-hidden="true">'+
            '<path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/>'+
            '<path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/>'+
            '<path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/>'+
            '<path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/>'+
          '</svg>'+
          '<span>Entrar com Google</span>'+
        '</button>'+
        '<p class="text-xs text-gray-400 text-center mt-5 leading-relaxed">O acesso é liberado apenas para e-mails cadastrados pela equipe.<br>Problemas para entrar? Fale com o administrador.</p>'+
        '<button onclick="navigate(\'catalog\')" class="w-full mt-2 text-gray-500 hover:text-green-700 text-sm py-2 transition-colors">Voltar a loja</button>'+
      '</div>'+
    '</div>'+
  '</div>';
}
function fbAuthAvailable(){return !!(window.firebase&&firebase.auth)}
function showLoginError(msg){
  const el=document.getElementById('login-error');
  if(!el)return;
  el.classList.remove('hidden');el.textContent=msg;
}
function clearLoginError(){
  const el=document.getElementById('login-error');
  if(el){el.classList.add('hidden');el.textContent='';}
}
// ============================================================
// LOGIN COM GOOGLE (Firebase Authentication)
// ============================================================
function normalizeEmail(v){ return String(v==null?'':v).trim().toLowerCase(); }

function googleAllowedEmails(){
  try{
    var list=(typeof GOOGLE_ALLOWED_EMAILS!=='undefined'&&Array.isArray(GOOGLE_ALLOWED_EMAILS))?GOOGLE_ALLOWED_EMAILS:[];
    return list.map(normalizeEmail).filter(Boolean);
  }catch(e){ return []; }
}

function googleInitials(name,email){
  var s=String(name||'').trim();
  if(!s) s=String(email||'').split('@')[0]||'AG';
  var parts=s.split(/\s+/).filter(Boolean);
  var ini=(parts[0]||'').charAt(0);
  if(parts.length>1) ini+=(parts[parts.length-1]||'').charAt(0);
  return (ini||'AG').toUpperCase().slice(0,2);
}

// Traduz a conta Google para o usuario do painel. A fonte de verdade e o
// cadastro em Firestore (agrovel_data/users); a lista GOOGLE_ALLOWED_EMAILS
// serve de atalho para a equipe entrar como administrador.
function resolveGoogleUser(authUser){
  var email=normalizeEmail(authUser&&authUser.email);
  if(!email) return null;
  var registered=(DB.users()||[]).find(function(x){ return x && normalizeEmail(x.email)===email; });
  if(registered){
    return {
      id: registered.id || ('g_'+email.replace(/[^a-z0-9]/g,'_')),
      name: registered.name || authUser.displayName || email,
      email: email,
      role: registered.role || 'admin',
      avatar: registered.avatar || googleInitials(authUser.displayName,email)
    };
  }
  if(googleAllowedEmails().indexOf(email)>=0){
    return {
      id: 'g_'+email.replace(/[^a-z0-9]/g,'_'),
      name: authUser.displayName || email,
      email: email,
      role: 'admin',
      avatar: googleInitials(authUser.displayName,email)
    };
  }
  return null;
}

// A sessao aceita precisa ter sido criada pelo provedor Google. Isso impede
// que uma conta antiga de e-mail/senha do Firebase continue valendo depois da
// migracao (o provedor de e-mail/senha pode ser desativado no console).
function isGoogleAuthUser(authUser){
  try{
    var providers=(authUser&&authUser.providerData)||[];
    return providers.some(function(p){ return p && p.providerId==='google.com'; });
  }catch(e){ return false; }
}

// Conclui a sessao Google: confere se o e-mail pode entrar, guarda o usuario
// atual e (se estiver na tela de login) abre o painel.
function applyGoogleSession(authUser){
  if(!authUser) return Promise.resolve(false);
  if(!isGoogleAuthUser(authUser)){
    var hadSession=!!DB.currentUser();
    DB.setCurrentUser(null);
    try{ firebase.auth().signOut().catch(function(){}); }catch(e){}
    renderUserMenu();
    if(hadSession) showToast('Sessão encerrada. Entre novamente com sua conta Google.','warn');
    return Promise.resolve(false);
  }
  // O cadastro de usuarios vem do Firestore. Espera a lista para nao barrar
  // um login valido quando a pagina recarrega apos o redirecionamento.
  var waitUsers=null;
  try{ waitUsers=DB._ensureData(['users']); }catch(e){}
  return Promise.resolve(waitUsers).catch(function(){}).then(function(){
    var u=resolveGoogleUser(authUser);
    if(!u){
      var wasLogged=!!DB.currentUser();
      DB.setCurrentUser(null);
      try{ firebase.auth().signOut().catch(function(){}); }catch(e){}
      renderUserMenu();
      if(State.view==='login'){
        showLoginError('A conta '+authUser.email+' nao tem acesso ao painel. Use uma conta autorizada pela Agrovel.');
      }else if(wasLogged){
        showToast('Sessão encerrada: conta sem acesso ao painel.','error');
      }
      return false;
    }
    DB.setCurrentUser(u);
    renderUserMenu();
    if(State.view==='login'){
      showToast('Bem-vindo, '+String(u.name||'').split(' ')[0]+'!');
      if(u.role==='guest') navigate('catalog');
      else navigate('admin');
    }
    return true;
  });
}

function initAuth(){
  // So carrega o modulo de auth se houver sessao Firebase persistida ou um
  // redirecionamento do login Google pendente; visitantes comuns do catalogo
  // nao baixam os ~132KB do firebase-auth.
  try{
    var hasSession=Object.keys(localStorage).some(function(k){
      return k.indexOf('firebase:')===0 || k.indexOf('firebaseAuth')===0;
    });
    if(!hasSession) return;
  }catch(e){ return; }
  ensureFirebaseAuth().then(function(){
    if(!fbAuthAvailable()) return;
    try{ firebase.auth().setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(function(){}); }catch(e){}
    // Retorno do login por redirecionamento (fallback de navegadores que
    // bloqueiam popup, como Safari/iOS e WebViews de apps).
    try{
      firebase.auth().getRedirectResult().then(function(result){
        if(result && result.user) applyGoogleSession(result.user);
      }).catch(function(err){ handleGoogleLoginError(err); });
    }catch(e){}
    try{
      firebase.auth().onAuthStateChanged(function(user){
        if(user){ applyGoogleSession(user); }
        else if(!DB.currentUser()){ renderUserMenu(); }
      });
    }catch(e){}
  });
}

// Popup funciona na maioria dos navegadores; no iOS/Safari e em WebViews o
// redirecionamento e mais confiavel (o popup costuma ser bloqueado).
function googleLoginUseRedirect(){
  try{
    var ua=navigator.userAgent||'';
    if(/iPhone|iPad|iPod/i.test(ua)) return true;
    if(window.navigator && window.navigator.standalone) return true;
    if(/Android/i.test(ua) && /; wv\)/i.test(ua)) return true;
  }catch(e){}
  return false;
}

function handleGoogleLoginError(err){
  var code=(err&&err.code)||'';
  console.error('Google login error',err);
  if(code==='auth/popup-closed-by-user'||code==='auth/cancelled-popup-request'||code==='auth/user-cancelled') return;
  var msg='Nao foi possivel entrar com o Google. Tente novamente.';
  if(code==='auth/unauthorized-domain'){
    msg='Este dominio ainda nao esta autorizado no Firebase. Adicione-o em Authentication > Settings > Dominios autorizados.';
  }else if(code==='auth/operation-not-allowed'){
    msg='O login com Google ainda nao esta ativado. Ative o provedor Google em Authentication > Metodo de login no Firebase Console.';
  }else if(code==='auth/network-request-failed'){
    msg='Falha de conexao. Verifique sua internet e tente novamente.';
  }else if(code==='auth/internal-error'){
    msg='Erro interno do Google. Tente novamente em alguns instantes.';
  }
  showLoginError(msg);
}

async function doGoogleLogin(){
  var btn=document.getElementById('google-login-btn');
  var original=btn?btn.innerHTML:'';
  if(btn){ btn.disabled=true; btn.innerHTML='<i class="fas fa-spinner fa-spin"></i><span>Conectando...</span>'; }
  clearLoginError();
  try{
    await ensureFirebaseAuth();
    if(!fbAuthAvailable()){
      showLoginError('Nao foi possivel carregar o login do Google. Verifique sua conexao e tente novamente.');
      return;
    }
    var provider=new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({prompt:'select_account'});
    if(googleLoginUseRedirect()){
      await firebase.auth().signInWithRedirect(provider);
      return; // a pagina recarrega e initAuth conclui o login
    }
    var result;
    try{
      result=await firebase.auth().signInWithPopup(provider);
    }catch(err){
      var c=(err&&err.code)||'';
      if(c==='auth/popup-blocked'||c==='auth/operation-not-supported-in-this-environment'||c==='auth/web-storage-unsupported'){
        await firebase.auth().signInWithRedirect(provider);
        return;
      }
      throw err;
    }
    if(result && result.user) await applyGoogleSession(result.user);
  }catch(err){
    handleGoogleLoginError(err);
  }finally{
    if(btn){ btn.disabled=false; btn.innerHTML=original; }
  }
}
function logout(){if(fbAuthAvailable()){try{firebase.auth().signOut()}catch(e){}}
  DB.setCurrentUser(null);navigate('catalog');showToast('Ate logo!')}

// ============================================================
// VIEW: BLOG (AgrovelInforma)
// ============================================================
// Assinatura fixa das publicacoes do blog. Nao depende de quem esta logado:
// o nome exibido no menu do painel continua sendo o do usuario.
var BLOG_AUTHOR_NAME='Agrovel';
function esc(s){
  return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function inlineFmt(s){
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
    .replace(/\*(.+?)\*/g,'<em>$1</em>')
    .replace(/\[(.+?)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener" class="text-green-600 underline">$1</a>');
}
function sanitizeHtml(h){
  var t=document.createElement('template');
  t.innerHTML=String(h==null?'':h);
  var content=t.content;
  content.querySelectorAll('script,style,object,embed').forEach(function(n){n.remove()});
  content.querySelectorAll('*').forEach(function(n){
    Array.prototype.slice.call(n.attributes).forEach(function(a){
      var name=a.name.toLowerCase();
      var v=(a.value||'').trim();
      if(name.indexOf('on')===0||name==='style') n.removeAttribute(a.name);
      else if((name==='href'||name==='src')&&/^\s*javascript:/i.test(v)) n.removeAttribute(a.name);
    });
  });
  return t.innerHTML;
}
function newsToHtml(txt){
  if(!txt) return '<p class="text-gray-700 leading-relaxed mb-3">Publicação sem conteúdo.</p>';
  txt=String(txt);
  if(/<[a-zA-Z!\/][^>]*>/.test(txt)) return sanitizeHtml(txt);
  var lines=txt.split('\n');
  var html='',list=false;
  function closeList(){if(list){html+='</ul>';list=false;}}
  lines.forEach(function(line){
    var t=line.trim();
    if(t===''){closeList();return;}
    if(t.indexOf('### ')==0){closeList();html+='<h3 class="text-base md:text-lg font-bold text-gray-800 mt-4 mb-2">'+inlineFmt(t.slice(4))+'</h3>';return;}
    if(t.indexOf('## ')==0){closeList();html+='<h2 class="text-lg md:text-xl font-bold text-gray-900 mt-6 mb-3">'+inlineFmt(t.slice(3))+'</h2>';return;}
    if(t.indexOf('# ')==0){closeList();html+='<h1 class="text-xl md:text-2xl font-bold text-gray-900 mt-6 mb-3">'+inlineFmt(t.slice(2))+'</h1>';return;}
    if(t.indexOf('- ')==0){if(!list){html+='<ul class="list-disc pl-5 my-3 space-y-1.5 text-gray-700">';list=true;}html+='<li>'+inlineFmt(t.slice(2))+'</li>';return;}
    closeList();
    html+='<p class="text-gray-700 leading-relaxed mb-3">'+inlineFmt(t)+'</p>';
  });
  closeList();
  return html;
}
function newsDate(d){
  if(!d) return '';
  var dt=new Date(d);
  if(isNaN(dt.getTime())) return '';
  var meses=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  return dt.getDate()+' de '+meses[dt.getMonth()]+' de '+dt.getFullYear();
}
function readingMinutes(content){
  var w=String(content||'').split(/\s+/).filter(Boolean).length;
  return Math.max(1,Math.round(w/180));
}
function newsCoverImg(n,cls){
  var src=n&&n.cover||'';
  var alt=esc((n&&n.title)||'Agrovel Informa');
  if(src&&String(src).indexOf('idb:')===0) return '<img data-idb="'+src+'" class="'+cls+'" alt="'+alt+'">';
  if(src) return '<img src="'+src+'" class="'+cls+'" alt="'+alt+'">';
  return '<div class="'+cls+' flex items-center justify-center bg-gradient-to-br from-green-100 to-emerald-100 text-green-400"><i class="fas fa-newspaper text-4xl md:text-5xl"></i></div>';
}
function newsVideoHTML(n){
  var v=n&&n.video;
  if(!v) return '';
  var vr=String(v);
  var id=ytEmbedId(vr);
  if(id) return '<div class="aspect-video rounded-2xl overflow-hidden bg-black mt-6 shadow-md"><iframe src="'+ytEmbedUrl(vr)+'" class="w-full h-full" title="'+esc(n&&n.title||'Vídeo')+'" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>';
  if(vr.indexOf('idb:')===0) return '<div class="aspect-video rounded-2xl overflow-hidden bg-black mt-6"><video data-idb="'+vr+'" controls playsinline class="w-full h-full"></video></div>';
  return '<div class="aspect-video rounded-2xl overflow-hidden bg-black mt-6"><video src="'+vr+'" controls playsinline class="w-full h-full"></video></div>';
}
function newsUrl(id){
  return sharePageUrl(newsPath(id));
}
function clipboardFallback(txt){
  var ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';
  document.body.appendChild(ta);ta.select();
  try{document.execCommand('copy');showToast('Link copiado!','success')}catch(e){showToast('N\u00e3o foi poss\u00edvel copiar o link','error')}
  document.body.removeChild(ta);
}
function copyToClipboard(txt){
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(txt).then(function(){showToast('Link copiado!','success')}).catch(function(){clipboardFallback(txt)});
  }else{clipboardFallback(txt);}
}
function shareNewsInstagram(id){
  var url=newsUrl(id);
  if(navigator.share){navigator.share({title:document.title,text:'Confira essa not\u00edcia da Agrovel:',url:url}).catch(function(){});}
  else copyToClipboard(url);
}
function blogCard(n){
  var vidTag=(n.video)?'<span class="absolute top-3 right-3 bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-lg"><i class="fas fa-play text-[9px]"></i>V\u00eddeo</span>':'';
  return '<a href="'+newsHref(n)+'" class="block bg-white rounded-2xl shadow-sm border border-green-100 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all cursor-pointer group">'+
    '<div class="relative overflow-hidden h-48 bg-white">'+newsCoverImg(n,'w-full h-full object-cover transition-transform duration-500 group-hover:scale-105')+vidTag+'</div>'+
    '<div class="p-5">'+
      '<div class="flex items-center gap-2 mb-2 text-xs">'+
        '<span class="text-green-700 font-semibold uppercase tracking-wide">'+esc(n.category||'Notícias')+'</span>'+
        '<span class="text-gray-300">&bull;</span>'+
        '<span class="text-gray-500">'+newsDate(n.createdAt)+'</span>'+
      '</div>'+
      '<h3 class="font-bold text-gray-900 leading-snug mb-2 line-clamp-2 group-hover:text-green-700 transition-colors">'+esc(n.title)+'</h3>'+
      '<p class="text-sm text-gray-500 leading-relaxed line-clamp-3 mb-4">'+esc(n.excerpt||'')+'</p>'+
      '<div class="flex items-center justify-between">'+
        '<span class="text-xs text-gray-400 flex items-center gap-1"><i class="fas fa-clock"></i>'+readingMinutes(n.content)+' min de leitura</span>'+
        '<span class="text-sm font-bold text-green-700 flex items-center gap-1">Ler <i class="fas fa-arrow-right text-xs transition-transform group-hover:translate-x-1"></i></span>'+
      '</div>'+
    '</div>'+
  '</a>';
}
function blogFeatured(n){
  return '<a href="'+newsHref(n)+'" class="block rounded-3xl overflow-hidden bg-white border border-green-100 shadow-md hover:shadow-xl transition-all cursor-pointer group mb-10">'+
    '<div class="grid grid-cols-1 lg:grid-cols-2 gap-0">'+
      '<div class="relative overflow-hidden h-64 lg:h-full min-h-[260px] bg-white">'+newsCoverImg(n,'w-full h-full object-cover transition-transform duration-700 group-hover:scale-105')+
      (n.video?'<span class="absolute top-4 right-4 bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 shadow-lg"><i class="fas fa-play text-[9px]"></i>V\u00eddeo</span>':'')+
      '</div>'+
      '<div class="p-6 md:p-10 flex flex-col justify-center">'+
        '<div class="inline-flex items-center gap-2 bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-xs font-bold mb-4 w-max"><i class="fas fa-star"></i> Destaque</div>'+
        '<div class="flex items-center gap-2 text-xs mb-3">'+
          '<span class="text-green-700 font-semibold uppercase tracking-wide">'+esc(n.category||'Notícias')+'</span>'+
          '<span class="text-gray-300">&bull;</span><span class="text-gray-500">'+newsDate(n.createdAt)+'</span>'+
        '</div>'+
        '<h2 class="text-2xl md:text-4xl font-extrabold text-gray-900 mb-4 leading-tight group-hover:text-green-700 transition-colors">'+esc(n.title)+'</h2>'+
        '<p class="text-gray-600 leading-relaxed mb-6 line-clamp-3">'+esc(n.excerpt||'')+'</p>'+
        '<div class="flex items-center gap-4">'+
          '<span class="bg-green-600 hover:bg-green-500 text-white font-bold px-5 py-3 rounded-xl transition-colors inline-flex items-center gap-2"><i class="fas fa-book-open text-sm"></i>Ler mat\u00e9ria completa</span>'+
          '<span class="text-xs text-gray-400">'+readingMinutes(n.content)+' min de leitura</span>'+
        '</div>'+
      '</div>'+
    '</div>'+
  '</a>';
}
function renderBlog(){
  // O blog saiu do boot publico (item 4): o doc "news" (466 KB) so desce
  // quando esta tela e aberta. Enquanto chega, mostra o carregamento.
  if(!DB.newsReady()&&!DB.loadError()&&!DB.dataFailed('news')){
    // Sem Firebase pronto, _ensureNews() resolveria false na hora e o render
    // entraria em loop de microtarefas. O boot re-renderiza o blog depois.
    if(DB.fire&&DB.fire.db){
      DB._ensureNews().then(function(){
        try{ if(State.view==='blog') render(); }catch(e){}
      });
    }
    return '<div class="max-w-3xl mx-auto px-4 py-24 text-center fade-in"><div class="flex flex-col items-center justify-center gap-4"><i class="fas fa-spinner fa-spin text-4xl text-green-500"></i><p class="text-gray-500 font-medium">Carregando publica\u00e7\u00f5es...</p></div></div>';
  }
  var all=(DB.news()||[]).filter(function(n){return n.active});
  var cats=[];
  all.forEach(function(n){if(n.category&&cats.indexOf(n.category)<0)cats.push(n.category)});
  cats.sort(function(a,b){return a.localeCompare(b)});
  var filter=State.blogCategory||'';
  var search=(State.blogSearch||'').toLowerCase();
  var list=all.filter(function(n){
    if(filter&&n.category!==filter)return false;
    if(search){
      var hay=(n.title+' '+(n.excerpt||'')+' '+(n.content||'')+' '+(n.tags||[]).join(' ')).toLowerCase();
      if(hay.indexOf(search)<0)return false;
    }
    return true;
  });
  list.sort(function(a,b){return new Date(b.createdAt)-new Date(a.createdAt)});
  var featured=null;
  var rest=list;
  if(!filter&&!search){
    var fi=list.findIndex(function(n){return n.featured});
    if(fi>=0){featured=list[fi];rest=list.filter(function(n){return n!==featured});}
  }
  return '<div class="fade-in">'+
    '<section class="relative bg-gradient-to-br from-green-900 via-green-800 to-emerald-900 text-white overflow-hidden">'+
      '<div class="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(245,158,11,0.12),transparent_55%)]"></div>'+
      '<div class="relative max-w-7xl mx-auto px-4 py-12 md:py-16 text-center">'+
        '<div class="inline-flex items-center gap-2 bg-amber-500/90 text-green-950 px-5 py-2 rounded-full text-sm font-bold mb-4 shadow-lg"><i class="fas fa-newspaper"></i> AGROVEL Informa</div>'+
        '<h1 class="text-3xl md:text-5xl font-bold leading-tight mb-4">Not\u00edcias, dicas e novidades<br><span class="text-amber-400">do Agroneg\u00f3cio</span></h1>'+
        '<p class="text-green-200 max-w-2xl mx-auto text-sm md:text-base">Acompanhe as \u00faltimas informa\u00e7\u00f5es, tecnologias e eventos que fazem a diferen\u00e7a no campo.</p>'+
      '</div>'+
    '</section>'+
    '<div class="max-w-7xl mx-auto px-4 py-8 md:py-12">'+
      '<div class="flex flex-col md:flex-row gap-3 md:gap-4 md:items-center mb-8">'+
        '<div class="flex-1 relative">'+
          '<i class="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>'+
          '<input id="blog-search" type="text" value="'+(State.blogSearch||'')+'" oninput="updateBlogSearch(this.value)" placeholder="Buscar no AGROVELinforma..." class="w-full pl-11 pr-4 py-3 rounded-xl border border-green-200 bg-white focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none transition-all">'+
        '</div>'+
        '<select id="blog-cat-select" onchange="setBlogCategory(this.value)" class="px-4 py-3 rounded-xl border border-green-200 bg-white focus:border-green-500 outline-none cursor-pointer md:w-72">'+
          '<option value="">Todas as categorias</option>'+
          cats.map(function(c){return '<option value="'+c+'" '+(filter===c?'selected':'')+'>'+c+'</option>'}).join('')+
        '</select>'+
      '</div>'+
      '<div id="blog-grid-area">'+
      ((filter||search)?'<div class="flex items-center gap-3 mb-8"><span class="text-sm text-gray-500">'+list.length+' publica\u00e7\u00f5es encontradas</span><button onclick="clearBlogFilters()" class="text-xs bg-green-100 text-green-700 px-3 py-1.5 rounded-full font-medium hover:bg-green-200 transition-colors"><i class="fas fa-times mr-1"></i>Limpar filtros</button></div>':'')+
      (featured?blogFeatured(featured):'')+
      (rest.length===0?'<div class="text-center py-20"><div class="text-6xl mb-4">\ud83d\udcf0</div><h3 class="text-xl font-bold text-gray-700 mb-2">Nenhuma publica\u00e7\u00e3o encontrada</h3><p class="text-gray-400 mb-6">Ajuste a busca ou os filtros.</p><button onclick="clearBlogFilters()" class="bg-green-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-green-700 transition-colors">Limpar Filtros</button></div>':
      '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">'+
        rest.map(function(n){return blogCard(n)}).join('')+
      '</div>')+
      '</div>'+
    '</div>'+
    '<section class="max-w-7xl mx-auto px-4 pb-14">'+
      '<div class="rounded-3xl bg-gradient-to-r from-green-900 to-emerald-800 p-6 md:p-10 text-white flex flex-col md:flex-row md:items-center md:justify-between gap-6">'+
        '<div>'+
          '<div class="inline-flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-widest mb-2"><i class="fas fa-comments"></i> Precisa de orienta\u00e7\u00e3o?</div>'+
          '<h3 class="text-xl md:text-2xl font-extrabold mb-1">Nossa equipe est\u00e1 pronta para ajudar.</h3>'+
          '<p class="text-green-200 text-sm">Tire d\u00favidas sobre produtos, manejo e sanidade com quem entende do campo.</p>'+
        '</div>'+
        '<a href="https://wa.me/'+getWhatsAppNumber()+'?text='+encodeURIComponent('Olá! Vim pelo AGROVEL Informa e gostaria de falar com um vendedor.')+'" target="_blank" rel="noopener" class="bg-amber-500 hover:bg-amber-400 text-green-950 font-bold px-6 py-3.5 rounded-xl whitespace-nowrap text-center"><i class="fab fa-whatsapp mr-2"></i>Falar com vendedor</a>'+
      '</div>'+
    '</section>'+
  '</div>';
}
function setBlogCategory(cat){State.blogCategory=cat||'';syncNavHash();render();}
function updateBlogResults(){
  var all=(DB.news()||[]).filter(function(n){return n.active});
  var filter=State.blogCategory||'';
  var search=(State.blogSearch||'').toLowerCase();
  var list=all.filter(function(n){
    if(filter&&n.category!==filter)return false;
    if(search){
      var hay=(n.title+' '+(n.excerpt||'')+' '+(n.content||'')+' '+(n.tags||[]).join(' ')).toLowerCase();
      if(hay.indexOf(search)<0)return false;
    }
    return true;
  });
  list.sort(function(a,b){return new Date(b.createdAt)-new Date(a.createdAt)});
  var featured=null;
  var rest=list;
  if(!filter&&!search){
    var fi=list.findIndex(function(n){return n.featured});
    if(fi>=0){featured=list[fi];rest=list.filter(function(n){return n!==featured});}
  }
  var html=((filter||search)?'<div class="flex items-center gap-3 mb-8"><span class="text-sm text-gray-500">'+list.length+' publica\u00e7\u00f5es encontradas</span><button onclick="clearBlogFilters()" class="text-xs bg-green-100 text-green-700 px-3 py-1.5 rounded-full font-medium hover:bg-green-200 transition-colors"><i class="fas fa-times mr-1"></i>Limpar filtros</button></div>':'')+
  (featured?blogFeatured(featured):'')+
  (rest.length===0?'<div class="text-center py-20"><div class="text-6xl mb-4">\ud83d\udcf0</div><h3 class="text-xl font-bold text-gray-700 mb-2">Nenhuma publica\u00e7\u00e3o encontrada</h3><p class="text-gray-400 mb-6">Ajuste a busca ou os filtros.</p><button onclick="clearBlogFilters()" class="bg-green-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-green-700 transition-colors">Limpar Filtros</button></div>':
  '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">'+
    rest.map(function(n){return blogCard(n)}).join('')+
  '</div>');
  var area=document.getElementById('blog-grid-area');
  if(area) area.innerHTML=html;
}
function updateBlogSearch(val){
  State.blogSearch=val;
  syncNavHash();
  if(val&&val.trim().length>=2)trackSearch(val.trim());
  if(window._bs)clearTimeout(window._bs);
  window._bs=setTimeout(function(){
    if(State.view!=='blog') return;
    if(document.getElementById('blog-grid-area')){updateBlogResults();}
    else{render();}
  },250);
}
function clearBlogFilters(){State.blogCategory='';State.blogSearch='';syncNavHash();render();}
function renderBlogPost(id){
  if(!DB.newsReady()&&!DB.loadError()&&!DB.dataFailed('news')){
    if(DB.fire&&DB.fire.db){
      DB._ensureNews().then(function(){
        try{ if(State.view==='blog-post') render(); }catch(e){}
      });
    }
  }
  var news=DB.news();
  var idx=news.findIndex(function(x){return x.id===id});
  var n=idx>=0?news[idx]:null;
  if(!n||!n.active){
    if(!DB.newsReady()&&!DB.loadError()&&!DB.dataFailed('news')) return '<div class="max-w-3xl mx-auto px-4 py-24 text-center fade-in"><div class="flex flex-col items-center justify-center gap-4"><i class="fas fa-spinner fa-spin text-4xl text-green-500"></i><p class="text-gray-500 font-medium">Carregando publica\u00e7\u00e3o...</p></div></div>';
    return '<div class="max-w-3xl mx-auto px-4 py-24 text-center fade-in"><div class="text-6xl mb-4">\ud83d\udced</div><h2 class="text-xl font-bold text-gray-700 mb-4">Publica\u00e7\u00e3o n\u00e3o encontrada</h2><button onclick="navigate(\'blog\')" class="bg-green-600 text-white px-6 py-3 rounded-xl font-medium">Voltar ao blog</button></div>';
  }
  if(!n.views)n.views=0;
  news[idx].views=n.views+1;
  DB.setNews(news);
  trackEvent('blog_view',{newsId:n.id,title:n.title,category:n.category||''});
  var related=DB.news().filter(function(x){return x.active&&x.category===n.category&&x.id!==n.id});
  if(related.length>3)related=related.slice(0,3);
  var shareText=encodeURIComponent('Confira esse artigo agro da Agrovel: '+n.title);
  var shareUrl='https://wa.me/'+getWhatsAppNumber()+'?text='+shareText;
  var nurl=newsUrl(n.id);
  var fbShareUrl='https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(nurl);
  var waShareUrl='https://api.whatsapp.com/send?text='+encodeURIComponent('Confira essa not\u00edcia da Agrovel: '+n.title+' '+nurl);
  return '<div class="max-w-4xl mx-auto px-4 py-8 md:py-12 fade-in">'+
    '<nav class="text-sm text-gray-500 mb-6 flex items-center gap-2 flex-wrap">'+
      (_appNavDepth>0?'<button onclick="goAppBack()" class="inline-flex items-center gap-1.5 hover:text-green-700 font-semibold"><i class="fas fa-arrow-left text-xs"></i>Voltar</button><i class="fas fa-chevron-right text-xs"></i>':'')+
      '<a href="'+appHref('')+'" class="hover:text-green-700">In\u00edcio</a><i class="fas fa-chevron-right text-xs"></i>'+
      '<a href="'+blogHref()+'" class="hover:text-green-700">AGROVEL Informa</a><i class="fas fa-chevron-right text-xs"></i>'+
      '<span class="text-gray-800 font-medium line-clamp-1">'+esc(n.title)+'</span>'+
    '</nav>'+
    '<div class="rounded-2xl border border-green-100 bg-white shadow-sm overflow-hidden">'+
      '<div class="relative h-64 md:h-96 bg-white">'+newsCoverImg(n,'w-full h-full object-cover')+'</div>'+
      newsVideoHTML(n)+
      '<div class="p-6 md:p-10">'+
        '<div class="flex items-center gap-2 mb-4 text-xs flex-wrap">'+
          '<span class="text-green-700 font-semibold uppercase tracking-wide bg-green-100 px-3 py-1 rounded-full">'+esc(n.category||'Not\u00edcias')+'</span>'+
          (n.featured?'<span class="bg-amber-100 text-amber-800 px-3 py-1 rounded-full font-bold"><i class="fas fa-star mr-1"></i>Destaque</span>':'')+
          (n.video?'<span class="bg-red-100 text-red-700 px-3 py-1 rounded-full font-bold"><i class="fas fa-video mr-1"></i>V\u00eddeo</span>':'')+
        '</div>'+
        '<h1 class="text-2xl md:text-4xl font-extrabold text-gray-900 leading-tight mb-4">'+esc(n.title)+'</h1>'+
        '<div class="flex items-center justify-between flex-wrap gap-3 mb-6 pb-6 border-b border-green-100">'+
          '<div class="flex items-center gap-3">'+
            '<div class="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center text-white font-bold text-sm">'+esc(BLOG_AUTHOR_NAME.charAt(0).toUpperCase())+'</div>'+
            '<div><div class="text-sm font-semibold text-gray-800">'+esc(BLOG_AUTHOR_NAME)+'</div><div class="text-xs text-gray-400">'+newsDate(n.createdAt)+' &bull; '+readingMinutes(n.content)+' min de leitura</div></div>'+
          '</div>'+
          '<div class="flex items-center gap-2">'+
            '<span class="text-xs text-gray-400"><i class="fas fa-eye mr-1"></i>'+(n.views||0)+' visualiza\u00e7\u00f5es</span>'+
            '<a href="'+shareUrl+'" target="_blank" rel="noopener" title="Compartilhar no WhatsApp" class="bg-green-100 text-green-700 hover:bg-green-600 hover:text-white w-9 h-9 rounded-full flex items-center justify-center transition-colors"><i class="fab fa-whatsapp"></i></a>'+
          '</div>'+
        '</div>'+
        '<div class="news-body">'+newsToHtml(n.content)+'</div>'+
        (n.tags&&n.tags.length?'<div class="flex flex-wrap gap-2 mt-6 pt-6 border-t border-green-100">'+n.tags.map(function(t){return '<span class="text-xs bg-green-50 text-green-700 border border-green-200 px-3 py-1 rounded-full">#'+esc(t)+'</span>'}).join('')+'</div>':'')+
        '<div class="mt-8 rounded-2xl border border-green-100 bg-gradient-to-br from-green-50 to-white p-6 md:p-8 text-center">'+
          '<div class="font-bold text-gray-900 text-lg mb-1">Compartilhe esta not\u00edcia</div>'+
          '<p class="text-sm text-gray-500 mb-5">Envie essa not\u00edcia para quem tamb\u00e9m vai gostar</p>'+
          '<div class="flex flex-wrap items-center justify-center gap-3">'+
            '<a href="'+waShareUrl+'" target="_blank" rel="noopener" class="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white font-semibold px-5 py-3 rounded-xl transition-colors"><i class="fab fa-whatsapp text-lg"></i>WhatsApp</a>'+
            '<a href="'+fbShareUrl+'" target="_blank" rel="noopener" class="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-3 rounded-xl transition-colors"><i class="fab fa-facebook-f"></i>Facebook</a>'+
            '<button onclick="shareNewsInstagram(\''+n.id+'\')" class="flex items-center gap-2 bg-gradient-to-r from-amber-500 via-pink-600 to-purple-600 hover:opacity-90 text-white font-semibold px-5 py-3 rounded-xl transition-opacity"><i class="fab fa-instagram text-lg"></i>Instagram</button>'+
          '</div>'+
        '</div>'+
      '</div>'+
    '</div>'+
    '<div class="mt-8 rounded-2xl bg-gradient-to-r from-green-900 to-emerald-800 p-6 md:p-8 text-white flex flex-col md:flex-row md:items-center md:justify-between gap-4">'+
      '<div><div class="font-bold text-lg mb-1">Ficou com d\u00favidas?</div><p class="text-green-200 text-sm">Fale com um vendedor Agrovel e receba orienta\u00e7\u00e3o especializada.</p></div>'+
      '<a href="https://wa.me/'+getWhatsAppNumber()+'?text='+encodeURIComponent('Olá! Vim pelo AGROVEL Informa e gostaria de falar com um vendedor.')+'" target="_blank" rel="noopener" class="bg-amber-500 hover:bg-amber-400 text-green-950 font-bold px-5 py-3 rounded-xl whitespace-nowrap text-center"><i class="fab fa-whatsapp mr-2"></i>Falar com vendedor</a>'+
    '</div>'+
    (related.length?'<div class="mt-12"><h2 class="text-xl md:text-2xl font-bold text-gray-900 mb-5">Leia tamb\u00e9m</h2><div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">'+related.map(blogCard).join('')+'</div></div>':'')+
  '</div>';
}

// ============================================================
// VIEW: SOBRE - DEPOIMENTOS (avaliacoes enviadas pelo publico)
// ============================================================
// Mensagens chegam com status 'pendente' e so aparecem no site
// depois de aprovadas no painel administrador (menu Depoimentos).
var RATING_LABELS={1:'P\u00e9ssimo',2:'Ruim',3:'Bom',4:'\u00d3timo',5:'Excelente'};
var TESTI_AVATAR_BGS=['from-green-600 to-emerald-700','from-amber-500 to-amber-600','from-emerald-600 to-teal-700','from-green-700 to-green-900','from-amber-600 to-orange-600'];

function testimonialInitials(name){
  var p=String(name||'').trim().split(/\s+/);
  var a=p[0]?p[0].charAt(0):'';
  var b=p.length>1?p[p.length-1].charAt(0):'';
  return((a+b).toUpperCase())||'?';
}
function testimonialAvatarBg(name){
  var s=String(name||''),n=0;
  for(var i=0;i<s.length;i++) n+=s.charCodeAt(i);
  return TESTI_AVATAR_BGS[n%TESTI_AVATAR_BGS.length];
}
function testimonialDate(d){
  try{ return new Date(d).toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'}); }
  catch(e){ return formatDate(d); }
}
function approvedTestimonials(){
  return (DB.testimonials()||[]).filter(function(t){return t&&t.status==='aprovado'&&t.text});
}
function testimonialRatingPicker(v){
  var out='';
  for(var i=1;i<=5;i++){
    out+='<button type="button" onclick="setTestimonialRating('+i+')" title="'+RATING_LABELS[i]+'"'+
      ' class="w-9 h-9 rounded-lg flex items-center justify-center transition-all hover:bg-amber-50">'+
      '<i class="fas fa-star text-lg '+(i<=v?'text-amber-400':'text-gray-300')+'"></i></button>';
  }
  return out;
}
function setTestimonialRating(v){
  v=Math.max(1,Math.min(5,parseInt(v,10)||5));
  var h=document.getElementById('dep-rating'); if(h) h.value=v;
  var s=document.getElementById('dep-stars'); if(s) s.innerHTML=testimonialRatingPicker(v);
  var l=document.getElementById('dep-rating-label'); if(l) l.textContent=RATING_LABELS[v]||'';
}
function testimonialCounter(){
  var t=document.getElementById('dep-text'),c=document.getElementById('dep-count');
  if(t&&c) c.textContent=t.value.length;
}
function submitTestimonial(){
  var nameEl=document.getElementById('dep-name');
  var cityEl=document.getElementById('dep-city');
  var textEl=document.getElementById('dep-text');
  var rateEl=document.getElementById('dep-rating');
  if(!nameEl||!textEl) return;
  var name=nameEl.value.trim();
  var city=cityEl?cityEl.value.trim():'';
  var text=textEl.value.trim();
  var rating=Math.max(1,Math.min(5,parseInt(rateEl?rateEl.value:5,10)||5));
  if(name.length<2){showToast('Informe seu nome para enviar o depoimento','warn');nameEl.focus();return}
  if(text.length<10){showToast('Escreva uma mensagem com pelo menos 10 caracteres','warn');textEl.focus();return}
  var list=DB.testimonials()||[];
  list.unshift({
    id:'t'+genId(),
    name:name.slice(0,60),
    city:city.slice(0,60),
    rating:rating,
    text:text.slice(0,600),
    status:'pendente',
    createdAt:new Date().toISOString()
  });
  DB.setTestimonials(list);
  trackEvent('testimonial',{name:name,rating:rating});
  showToast('Depoimento enviado! Ser\u00e1 publicado ap\u00f3s aprova\u00e7\u00e3o da equipe.','success');
  var sec=document.getElementById('about-testimonials');
  if(sec){ 
    sec.innerHTML=renderTestimonialsSection();
    setTimeout(function(){initTestimonialsCarousel();},50);
  }
}
function renderTestimonialsSection(){
  var approved=approvedTestimonials().slice().sort(function(a,b){return new Date(b.createdAt)-new Date(a.createdAt)});
  var avg=0;
  if(approved.length){
    var sum=0;
    approved.forEach(function(t){sum+=Number(t.rating)||0});
    avg=sum/approved.length;
  }
  var board='';
  if(approved.length){
    board=    '<div class="testimonials-carousel carousel w-full relative" data-autoplay="4000" data-pause-on-hover="true">'+
      '<button class="carousel-arrow prev" aria-label="Anterior"><i class="fas fa-chevron-left"></i></button>'+
      '<button class="carousel-arrow next" aria-label="Próximo"><i class="fas fa-chevron-right"></i></button>'+
      '<div class="carousel-track">'+
        approved.map(function(t){
          return '<div class="carousel-slide">'+
            '<article class="relative bg-white rounded-2xl p-5 shadow-sm border border-green-100 hover:shadow-md transition-shadow overflow-hidden h-full flex flex-col">'+
              '<div class="absolute -top-4 -right-1 text-7xl leading-none text-green-50 font-serif select-none pointer-events-none">&ldquo;</div>'+
              '<div class="relative flex items-center justify-between mb-2.5">'+
                '<div class="flex gap-0.5">'+stars(t.rating)+'</div>'+
                '<span class="text-[11px] font-medium text-gray-300">'+testimonialDate(t.createdAt)+'</span>'+
              '</div>'+
              '<p class="relative text-sm text-gray-600 leading-relaxed mb-4 whitespace-pre-line flex-1">"'+esc(t.text)+'"</p>'+
              '<div class="relative flex items-center gap-3 pt-3 border-t border-gray-100 mt-auto">'+
                '<div class="w-10 h-10 rounded-full bg-gradient-to-br '+testimonialAvatarBg(t.name)+' text-white flex items-center justify-center text-[11px] font-bold flex-shrink-0">'+testimonialInitials(t.name)+'</div>'+
                '<div class="min-w-0">'+
                  '<div class="text-sm font-bold text-gray-900 truncate flex items-center gap-1.5">'+esc(t.name)+'<i class="fas fa-circle-check text-green-500 text-[11px] flex-shrink-0" title="Depoimento verificado"></i></div>'+
                  '<div class="text-xs text-gray-400 truncate">'+(t.city?esc(t.city):'Cliente Agrovel')+'</div>'+
                '</div>'+
              '</div>'+
            '</article>'+
          '</div>';
        }).join('')+
      '</div>'+
      '<div class="carousel-dots">'+
        approved.map(function(_,idx){return '<button class="carousel-dot '+(idx===0?'active':'')+'" data-index="'+idx+'"></button>'}).join('')+
      '</div>'+
    '</div>';
  } else {
    board='<div class="bg-white rounded-2xl border border-dashed border-green-200 p-10 text-center">'+
      '<div class="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center text-green-600 mx-auto mb-4 text-2xl"><i class="fas fa-comment-dots"></i></div>'+
      '<h3 class="font-bold text-gray-800 mb-1">Seja o primeiro a deixar um depoimento</h3>'+
      '<p class="text-sm text-gray-500 max-w-sm mx-auto leading-relaxed">Conte como foi a sua experi&ecirc;ncia com a Agrovel. Assim que sua mensagem for aprovada, ela aparece aqui.</p>'+
    '</div>';
  }
  var summary='';
  if(approved.length){
    summary='<div class="inline-flex items-center gap-4 bg-white border border-green-100 rounded-2xl px-5 py-3 shadow-sm mt-6">'+
      '<div class="text-3xl font-extrabold text-gray-900 leading-none">'+avg.toFixed(1).replace('.',',')+'</div>'+
      '<div class="text-left">'+
        '<div class="flex gap-0.5 mb-1">'+stars(avg)+'</div>'+
        '<div class="text-xs text-gray-400">M&eacute;dia de '+approved.length+' depoimento'+(approved.length>1?'s':'')+' aprovado'+(approved.length>1?'s':'')+'</div>'+
      '</div>'+
      '<div class="w-px h-10 bg-green-100"></div>'+
      '<div class="text-xs text-gray-500 leading-snug max-w-[10rem]"><i class="fas fa-shield-alt text-green-600 mr-1"></i>Mensagens moderadas antes de serem publicadas.</div>'+
    '</div>';
  }
  var formHtml='<div class="bg-white rounded-2xl border border-green-100 shadow-sm overflow-hidden lg:sticky lg:top-24">'+
    '<div class="bg-gradient-to-r from-green-900 to-emerald-800 px-5 py-4 text-white">'+
      '<h3 class="font-bold text-base flex items-center gap-2"><i class="fas fa-pen-nib text-amber-400"></i>Deixe seu depoimento</h3>'+
      '<p class="text-green-200 text-xs mt-1 leading-relaxed"><i class="fas fa-shield-alt mr-1"></i>Sua mensagem &eacute; revisada pela equipe antes de aparecer no site.</p>'+
    '</div>'+
    '<div class="p-5 space-y-4">'+
      '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">'+
        '<div><label class="text-sm text-gray-600 mb-1.5 block" for="dep-name">Seu nome *</label>'+
          '<input id="dep-name" type="text" maxlength="60" autocomplete="name" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none text-sm" placeholder="Como devemos chamar voc&ecirc;"></div>'+
        '<div><label class="text-sm text-gray-600 mb-1.5 block" for="dep-city">Cidade</label>'+
          '<input id="dep-city" type="text" maxlength="60" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none text-sm" placeholder="Ex: Iju&iacute; - RS"></div>'+
      '</div>'+
      '<div>'+
        '<label class="text-sm text-gray-600 mb-1.5 block">Sua nota</label>'+
        '<div class="flex items-center gap-3">'+
          '<div id="dep-stars" class="flex items-center gap-1.5">'+testimonialRatingPicker(5)+'</div>'+
          '<span id="dep-rating-label" class="text-xs font-bold text-green-700">'+RATING_LABELS[5]+'</span>'+
        '</div>'+
        '<input type="hidden" id="dep-rating" value="5">'+
      '</div>'+
      '<div>'+
        '<label class="text-sm text-gray-600 mb-1.5 block" for="dep-text">Sua mensagem *</label>'+
        '<textarea id="dep-text" rows="4" maxlength="600" oninput="testimonialCounter()" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none text-sm resize-none" placeholder="Conte como foi seu atendimento, a qualidade dos produtos ou o atendimento da equipe..."></textarea>'+
        '<div class="text-right text-xs text-gray-400 mt-1"><span id="dep-count">0</span>/600</div>'+
      '</div>'+
      '<button onclick="submitTestimonial()" class="w-full bg-amber-500 hover:bg-amber-400 text-green-950 font-bold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"><i class="fas fa-paper-plane"></i>Enviar depoimento</button>'+
    '</div>'+
  '</div>';
  return '<div class="text-center mb-8">'+
      '<div class="inline-flex items-center gap-2 bg-amber-500 text-green-950 px-4 py-1.5 rounded-full text-sm font-bold mb-4 shadow"><i class="fas fa-comment-dots"></i> Depoimentos</div>'+
      '<h2 class="text-2xl md:text-4xl font-bold text-gray-900 mb-3">O que nossos clientes <span class="text-green-700">dizem</span></h2>'+
      '<p class="text-gray-600 max-w-2xl mx-auto text-sm md:text-base leading-relaxed">Mensagens reais de quem confia na Agrovel. Avalie o atendimento e deixe a sua experi&ecirc;ncia tamb&eacute;m.</p>'+
      summary+
    '</div>'+
    '<div class="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">'+
      '<div class="lg:col-span-3">'+
        '<div class="flex items-center justify-between mb-4">'+
          '<h3 class="font-bold text-gray-900 flex items-center gap-2"><i class="fas fa-award text-amber-500"></i>Experi&ecirc;ncias reais</h3>'+
          '<span class="text-xs font-medium text-gray-400 bg-white border border-green-100 px-3 py-1.5 rounded-full">'+approved.length+' publicado'+(approved.length===1?'':'s')+'</span>'+
        '</div>'+
        board+
      '</div>'+
      '<div class="lg:col-span-2">'+formHtml+'</div>'+
    '</div>';
}

// ============================================================
// VIEW: SOBRE
// ============================================================
function renderNotFound(){
  return '<div class="max-w-3xl mx-auto px-4 py-20 text-center fade-in">'+
    '<p class="text-6xl font-extrabold text-green-700 mb-3">404</p>'+
    '<h1 class="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Página não encontrada</h1>'+
    '<p class="text-gray-600 leading-relaxed mb-8">O endereço que você tentou abrir não existe ou foi movido. Volte ao catálogo da Agrovel ou fale com um vendedor.</p>'+
    '<div class="flex flex-wrap justify-center gap-3">'+
      '<a href="'+appHref('')+'" class="bg-green-600 hover:bg-green-500 text-white font-bold px-6 py-3 rounded-xl transition-colors"><i class="fas fa-store mr-2"></i>Ir para o catálogo</a>'+
      '<a href="'+aboutHref()+'" class="bg-white border-2 border-green-500 text-green-700 hover:bg-green-50 font-bold px-6 py-3 rounded-xl transition-colors"><i class="fas fa-info-circle mr-2"></i>Sobre a Agrovel</a>'+
    '</div>'+
  '</div>';
}

function renderAbout(){
  return '<div class="max-w-5xl mx-auto px-4 py-10 md:py-16 fade-in">'+
    '<section class="text-center mb-12">'+
      '<img src="img/logo.webp" alt="Agrovel" class="h-16 md:h-20 w-auto mx-auto mb-6">'+
      '<div class="inline-flex items-center gap-2 bg-amber-500 text-green-950 px-4 py-1.5 rounded-full text-sm font-bold mb-4 shadow"><i class="fas fa-medal"></i> Desde 1996 &bull; Iju&iacute; - RS</div>'+
      '<h1 class="text-3xl md:text-5xl font-bold text-gray-900 mb-4">Mais que Produtos, <span class="text-green-700">Solu&ccedil;&otilde;es.</span></h1>'+
      '<p class="text-gray-600 max-w-2xl mx-auto text-base md:text-lg leading-relaxed">Há 30 anos a Agrovel Agroveterinária caminha lado a lado com o produtor rural, o criador e quem cuida dos animais. Oferecemos medicamentos veterinários, nutrição animal, equipamentos e insumos com procedência garantida e atendimento técnico especializado.</p>'+
    '</section>'+
    '<section class="grid grid-cols-1 md:grid-cols-3 gap-5 mb-12">'+
      [
        {icon:'fa-bullseye',title:'Miss&atilde;o',text:'Oferecer soluções completas para a saúde animal e o agronegócio, unindo produtos de qualidade, orientação técnica e atendimento próximo, gerando confiança e resultados no campo.'},
        {icon:'fa-eye',title:'Vis&atilde;o',text:'Ser referência regional em produtos e tecnologias para o agronegócio, acompanhando a evolução do setor e contribuindo para o sucesso de quem produz.'},
        {icon:'fa-handshake',title:'Valores',text:'Qualidade, transparência, respeito ao produtor e compromisso com o bem-estar animal em cada atendimento.'}
      ].map(function(v){
        return '<div class="bg-white rounded-2xl p-6 shadow-sm border border-green-100 text-center">'+
          '<div class="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center text-green-700 mx-auto mb-4"><i class="fas '+v.icon+' text-xl"></i></div>'+
          '<h3 class="font-bold text-gray-900 mb-2">'+v.title+'</h3>'+
          '<p class="text-sm text-gray-500 leading-relaxed">'+v.text+'</p>'+
        '</div>';
      }).join('')+
    '</section>'+
    '<section class="mb-12">'+
      '<div class="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-green-100">'+
        '<h3 class="font-bold text-gray-900 text-lg mb-5 flex items-center gap-2"><i class="fas fa-clock text-green-600"></i>Hor&aacute;rios de Atendimento</h3>'+
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">'+
          '<div class="bg-green-50 border border-green-100 rounded-xl p-4 text-center">'+
            '<div class="text-xs font-bold text-green-700 uppercase tracking-wide mb-2 flex items-center justify-center gap-2"><i class="fas fa-briefcase"></i>Segunda a sexta</div>'+
            '<div class="text-sm text-gray-700 leading-relaxed"><span class="font-semibold">08:00</span> &agrave;s <span class="font-semibold">12:00</span><br><span class="font-semibold">13:30</span> &agrave;s <span class="font-semibold">17:54</span></div>'+
          '</div>'+
          '<div class="bg-green-50 border border-green-100 rounded-xl p-4 text-center">'+
            '<div class="text-xs font-bold text-green-700 uppercase tracking-wide mb-2 flex items-center justify-center gap-2"><i class="fas fa-calendar-day"></i>S&aacute;bados</div>'+
            '<div class="text-sm text-gray-700 leading-relaxed"><span class="font-semibold">Fechado</span></div>'+
          '</div>'+
        '</div>'+
        '<div class="bg-amber-50 border-2 border-amber-400 rounded-xl p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">'+
          '<div class="flex items-center gap-3">'+
            '<div class="w-11 h-11 bg-amber-500 rounded-full flex items-center justify-center text-white flex-shrink-0 shadow"><i class="fas fa-bell text-lg"></i></div>'+
            '<div>'+
              '<div class="font-extrabold text-gray-900 flex items-center gap-2"><i class="fas fa-star text-amber-500 text-xs"></i>Plant&atilde;o<i class="fas fa-star text-amber-500 text-xs"></i></div>'+
              '<div class="text-sm text-gray-600">Atendimento de emerg&ecirc;ncia &bull; fora do hor&aacute;rio regular</div>'+
            '</div>'+
          '</div>'+
          '<div class="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">'+
            '<a href="https://wa.me/5555991551851?text='+encodeURIComponent('Olá! Preciso do serviço de Plantão da Agrovel.')+'" target="_blank" rel="noopener" class="bg-green-600 hover:bg-green-500 text-white font-bold px-5 py-3 rounded-xl transition-colors inline-flex items-center justify-center gap-2 text-center whitespace-nowrap"><i class="fab fa-whatsapp"></i>Plant&atilde;o &bull; 55 99155-1851</a>'+
            '<a href="https://wa.me/5555991021842?text='+encodeURIComponent('Olá! Preciso do serviço de Plantão da Agrovel.')+'" target="_blank" rel="noopener" class="bg-green-600 hover:bg-green-500 text-white font-bold px-5 py-3 rounded-xl transition-colors inline-flex items-center justify-center gap-2 text-center whitespace-nowrap"><i class="fab fa-whatsapp"></i>Plant&atilde;o &bull; 55 99102-1842</a>'+
          '</div>'+
        '</div>'+
      '</div>'+
    '</section>'+
    '<section class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">'+
      '<div class="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-green-100">'+
        '<h3 class="font-bold text-gray-900 text-lg mb-4 flex items-center gap-2"><i class="fas fa-box-open text-green-600"></i>O que voc&ecirc; encontra na Agrovel</h3>'+
        '<ul class="space-y-2.5 text-sm text-gray-600">'+
          '<li class="flex items-start gap-2"><i class="fas fa-check-circle text-green-500 mt-0.5"></i>Ra&ccedil;&otilde;es e nutri&ccedil;&atilde;o animal para todas as esp&eacute;cies;</li>'+
          '<li class="flex items-start gap-2"><i class="fas fa-check-circle text-green-500 mt-0.5"></i>Medicamentos veterin&aacute;rios com proced&ecirc;ncia e registro;</li>'+
          '<li class="flex items-start gap-2"><i class="fas fa-check-circle text-green-500 mt-0.5"></i>Equipamentos, ferramentas e EPIs para o trabalho rural;</li>'+
          '<li class="flex items-start gap-2"><i class="fas fa-check-circle text-green-500 mt-0.5"></i>Sementes e insumos para pastagens e lavouras;</li>'+
          '<li class="flex items-start gap-2"><i class="fas fa-check-circle text-green-500 mt-0.5"></i>Farm&aacute;cia veterin&aacute;ria e itens para o seu pet.</li>'+
        '</ul>'+
      '</div>'+
      '<div class="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-green-100">'+
        '<h3 class="font-bold text-gray-900 text-lg mb-4 flex items-center gap-2"><i class="fas fa-map-marker-alt text-green-600"></i>Onde estamos</h3>'+
        '<div class="space-y-2 text-sm text-gray-600 mb-4">'+
          '<p><i class="fas fa-map-marker-alt text-green-500 mr-2"></i><strong>Endere&ccedil;o:</strong> <a href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('Av. 21 de Abril, 1004 - Bairro Osvaldo Aranha, Ijuí - RS, CEP 98703-498')+'" target="_blank" rel="noopener" class="text-green-700 font-semibold underline hover:text-green-800">Av. 21 de Abril, 1004 - Bairro Osvaldo Aranha, Iju&iacute; - RS - CEP 98703-498</a></p>'+
          '<p><i class="fas fa-phone text-green-500 mr-2"></i><strong>Telefone:</strong> (55) 3332-4124</p>'+
          '<p><i class="fab fa-whatsapp text-green-500 mr-2"></i><strong>WhatsApp:</strong> (55) 99109-5001</p>'+
          '<p><i class="fab fa-instagram text-green-500 mr-2"></i><strong>Instagram:</strong> @agrovelagroveterinaria</p>'+
        '</div>'+
        '<p class="text-sm italic text-gray-500 border-l-2 border-green-300 pl-3 mb-4 leading-relaxed">Somos de Iju&iacute; &ndash; RS, prontos para atender voc&ecirc; com a mesma dedica&ccedil;&atilde;o de sempre. Fale conosco e descubra como podemos ajudar no seu dia a dia.</p>'+
        '<a href="https://wa.me/'+getWhatsAppNumber()+'?text='+encodeURIComponent('Olá! Quero saber mais sobre a Agrovel.')+'" target="_blank" rel="noopener" class="inline-flex items-center gap-2 bg-green-600 hover:bg-green-500 text-white font-bold px-5 py-3 rounded-xl transition-colors"><i class="fab fa-whatsapp"></i>Falar com a Agrovel</a>'+
      '</div>'+
    '</section>'+
    '<section id="about-testimonials" class="mb-12">'+renderTestimonialsSection()+'</section>'+
    '<section class="rounded-3xl bg-gradient-to-r from-green-900 to-emerald-800 p-8 md:p-12 text-center text-white">'+
      '<h2 class="text-2xl md:text-3xl font-extrabold mb-3">Vamos conversar?</h2>'+
      '<p class="text-green-200 max-w-xl mx-auto mb-6">Visite nossa loja, acompanhe o <a href="'+blogHref()+'" class="text-amber-400 font-bold underline hover:text-amber-300">AGROVEL Informa</a> e fique por dentro das novidades do agroneg&oacute;cio.</p>'+
      '<a href="'+appHref('')+'" class="inline-block bg-amber-500 hover:bg-amber-400 text-green-950 font-bold px-8 py-4 rounded-xl transition-colors"><i class="fas fa-store mr-2"></i>Ver o cat&aacute;logo</a>'+
    '</section>'+
  '</div>';
}

// ============================================================
// ADMIN LAYOUT
// ============================================================
function renderAdmin(){
  const u=DB.currentUser();
  if(!u) return'';
  const isAdm=u.role==='admin';
  const isSel=u.role==='seller';
  const roleColors={admin:'bg-green-500',seller:'bg-blue-500'};
  const navItems=[
    {id:'dashboard',icon:'fa-tachometer-alt',label:'Dashboard',role:'admin'},
    {id:'products',icon:'fa-box-open',label:'Produtos',role:'both'},
    //{id:'orders',icon:'fa-receipt',label:'Pedidos',role:'admin'},
    //{id:'customers',icon:'fa-users',label:'Clientes',role:'admin'},
    {id:'categories',icon:'fa-tags',label:'Categorias',role:'admin'},
    {id:'promos',icon:'fa-bullhorn',label:'Promo\u00e7\u00f5es',role:'admin'},
    {id:'bombastico',icon:'fa-bomb',label:'Bomb\u00e1stico',role:'admin'},
    {id:'highlights',icon:'fa-star',label:'Destaques',role:'admin'},
    {id:'copilot',icon:'fa-robot',label:'Copilot IA',role:'admin'},
    {id:'whatsapp',icon:'fab fa-whatsapp',label:'WhatsApp',role:'admin'},
    {id:'testimonials',icon:'fa-comment-dots',label:'Depoimentos',role:'admin'},
    {id:'news',icon:'fa-newspaper',label:'Not\u00edcias',role:'admin'},
  ].filter(function(n){return n.role==='both'||(isAdm&&n.role==='admin')||(isSel&&n.role==='both')});
  return'<div class="flex h-screen bg-gray-50" id="admin-wrap">'+
    '<div class="admin-mobile-overlay" onclick="closeAdminSidebar()"></div>'+
    '<aside class="admin-sidebar w-64 bg-green-900 flex flex-col flex-shrink-0 h-screen">'+
      '<div class="p-5 border-b border-green-800 flex items-center justify-between">'+
          '<button onclick="navigate(\'catalog\')" class="flex items-center gap-3 text-white hover:opacity-80 transition-opacity">'+
          '<img src="img/logo.webp" alt="Agrovel" class="h-9 w-auto">'+
          '<div><div class="font-bold text-sm">Agrovel</div><div class="text-green-400 text-xs">Painel Admin</div></div>'+
        '</button>'+
        '<button onclick="closeAdminSidebar()" class="md:hidden text-green-400 hover:text-white text-lg"><i class="fas fa-times"></i></button>'+
      '</div>'+
      '<nav class="flex-1 p-3 space-y-1 overflow-y-auto">'+
        navItems.map(function(n){
          var badge='';
          if(n.id==='testimonials'){
            var pendCount=(DB.testimonials()||[]).filter(function(x){return x&&x.status==='pendente'}).length;
            if(pendCount>0) badge='<span class="ml-auto bg-amber-500 text-green-950 text-[11px] font-bold px-2 py-0.5 rounded-full">'+pendCount+'</span>';
          }
          return '<div onclick="switchAdminSection(\''+n.id+'\');closeAdminSidebar()" id="nav-'+n.id+'"'+
          ' class="admin-link'+(State.adminSection===n.id?' bg-green-800 text-white':'')+'">'+
          '<i class="fas '+n.icon+' w-5 text-center"></i><span>'+n.label+'</span>'+badge+
        '</div>'}).join('')+
      '</nav>'+
      '<div class="p-4 border-t border-green-800 sidebar-user-section">'+
        '<div class="flex items-center gap-3 text-green-200 mb-3">'+
          '<div class="w-8 h-8 '+(roleColors[u.role]||'bg-gray-500')+' rounded-full flex items-center justify-center text-white text-xs font-bold">'+u.avatar+'</div>'+
          '<div><div class="text-sm font-medium text-white">'+u.name+'</div><div class="text-xs capitalize">'+u.role+'</div></div>'+
        '</div>'+
        '<button onclick="logout()" class="w-full flex items-center gap-2 text-xs text-green-300 hover:text-white transition-colors py-2 px-3 rounded-lg hover:bg-green-800">'+
          '<i class="fas fa-sign-out-alt"></i>Sair da conta'+
        '</button>'+
      '</div>'+
    '</aside>'+
    '<main class="flex-1 overflow-y-auto">'+
      '<div class="md:hidden bg-green-900 p-3 flex items-center gap-3 sticky top-0 z-10">'+
        '<button onclick="toggleAdminSidebar()" class="text-white text-xl p-2 rounded-lg hover:bg-green-800 transition-colors"><i class="fas fa-bars"></i></button>'+
        '<span class="text-white font-bold text-sm">Agrovel Admin</span>'+
      '</div>'+
      '<div id="admin-content" class="admin-content-area p-6"></div>'+
    '</main>'+
  '</div>';
}

function getWhatsAppNumber(){
  var n=DB.g('whatsappNumber');
  return(n||'').replace(/\D/g,'')||'5555991095001';
}

function getWhatsAppLink(msg){
  return'https://wa.me/'+getWhatsAppNumber()+'?text='+encodeURIComponent(msg||'');
}

function renderAdminWhatsApp(){
  var current=getWhatsAppNumber();
  var ddd=current.slice(2,4);
  var num=current.slice(4);
  var country=current.slice(0,2);
  return'<div class="p-4 md:p-8 fade-in max-w-2xl">'+
    '<div class="flex items-center gap-3 mb-6">'+
      '<button onclick="switchAdminSection(\'dashboard\')" class="text-gray-400 hover:text-gray-700 transition-colors"><i class="fas fa-arrow-left text-lg"></i></button>'+
      '<div><h1 class="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2"><i class="fab fa-whatsapp text-green-500"></i> WhatsApp</h1>'+
      '<p class="text-gray-400 text-sm">Configure o numero que recebe as mensagens dos clientes</p></div>'+
    '</div>'+
    '<div class="bg-white rounded-2xl p-5 md:p-6 shadow-sm border border-green-100 mb-6">'+
      '<h3 class="font-bold text-gray-800 mb-4">Numero atual</h3>'+
      '<div class="flex items-center gap-3 p-4 bg-green-50 rounded-xl border border-green-200 mb-4">'+
        '<i class="fab fa-whatsapp text-green-600 text-xl"></i>'+
        '<div>'+
          '<div class="text-lg font-bold text-green-700">'+current.replace(/^(\d{2})(\d{2})(\d+)$/,'($2) $3')+'</div>'+
          '<div class="text-xs text-gray-500">Formato: '+country+' (DDD) numero</div>'+
        '</div>'+
      '</div>'+
    '</div>'+
    '<div class="bg-white rounded-2xl p-5 md:p-6 shadow-sm border border-green-100 mb-6">'+
      '<h3 class="font-bold text-gray-800 mb-4">Alterar numero</h3>'+
      '<p class="text-sm text-gray-500 mb-4">Informe o numero completo com codigo do pais (55), DDD e numero.</p>'+
      '<div class="space-y-4">'+
        '<div>'+
          '<label class="text-sm text-gray-600 mb-1.5 block">Codigo do Pais</label>'+
          '<input id="wa-country" type="number" value="'+country+'" maxlength="2"'+
            ' class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none"'+
            ' placeholder="55" oninput="previewWhatsApp()">'+
        '</div>'+
        '<div>'+
          '<label class="text-sm text-gray-600 mb-1.5 block">DDD</label>'+
          '<input id="wa-ddd" type="number" value="'+ddd+'" maxlength="2"'+
            ' class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none"'+
            ' placeholder="11" oninput="previewWhatsApp()">'+
        '</div>'+
        '<div>'+
          '<label class="text-sm text-gray-600 mb-1.5 block">Numero (com 9 digitos)</label>'+
          '<input id="wa-number" type="number" value="'+num+'" maxlength="9"'+
            ' class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none"'+
            ' placeholder="991095001" oninput="previewWhatsApp()">'+
        '</div>'+
        '<div id="wa-preview" class="p-3 bg-gray-50 rounded-xl text-sm text-gray-600">'+
          'Preview: <span class="font-mono font-bold text-green-700">'+current+'</span>'+
        '</div>'+
        '<button onclick="saveWhatsAppNumber()" class="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3.5 rounded-xl transition-all hover:shadow-lg flex items-center justify-center gap-2"><i class="fas fa-save"></i>Salvar Numero</button>'+
      '</div>'+
    '</div>'+
  '</div>';
}

function previewWhatsApp(){
  var c=(document.getElementById('wa-country').value||'').replace(/\D/g,'');
  var d=(document.getElementById('wa-ddd').value||'').replace(/\D/g,'');
  var n=(document.getElementById('wa-number').value||'').replace(/\D/g,'');
  var full=c+d+n;
  var el=document.getElementById('wa-preview');
  if(el) el.innerHTML='Preview: <span class="font-mono font-bold text-green-700">'+(full||'Incomplete')+'</span>';
}

function saveWhatsAppNumber(){
  var c=(document.getElementById('wa-country').value||'').replace(/\D/g,'');
  var d=(document.getElementById('wa-ddd').value||'').replace(/\D/g,'');
  var n=(document.getElementById('wa-number').value||'').replace(/\D/g,'');
  var full=c+d+n;
  if(full.length<10){showToast('Informe um numero valido (pais + DDD + numero)','warn');return}
  DB.s('whatsappNumber',full);
  showToast('Numero do WhatsApp atualizado com sucesso!');
  renderAdminSection();
}

function renderAdminSection(){
  const el=document.getElementById('admin-content');
  if(!el) return;
  // Sessao admin + catalogo completo em memoria = oportunidade de criar/atualizar
  // o indice leve (products_index) usado pelos visitantes e de gerar as
  // miniaturas dos produtos antigos. Guardado e silencioso.
  try{ DB._maybeBackfillIndex(); }catch(e){}
  try{ DB._maybeBackfillThumbs(); }catch(e){}
  // Promocoes antigas com imagem em base64 engordavam o doc baixado por todos.
  try{ _maybeMigratePromoMedia(); }catch(e){}
  // Fotos que ficaram presas no armazenamento local (idb:) sao reenviadas ao
  // Storage automaticamente neste aparelho (roda uma vez por minuto).
  try{ repairProductsMedia(); }catch(e){}
  // Pedidos/clientes e noticias nao vem mais no boot publico: carrega o dado
  // da tela aberta e redesenha quando ele chega (uma unica vez).
  var _lazy=[];
  if(State.adminSection==='dashboard'||State.adminSection==='orders'||State.adminSection==='customers'||State.adminSection==='copilot') _lazy=['orders','customers'];
  else if(State.adminSection==='news'||State.adminSection==='news-form') _lazy=['news'];
  var _lazyPending=false;
  if(_lazy.length&&_lazy.some(function(k){return !DB.dataLoaded(k);})){
    _lazyPending=true;
    DB._ensureData(_lazy).then(function(loaded){
      if(!loaded) return;
      try{ if(document.getElementById('admin-content')) renderAdminSection(); }catch(e){}
    });
  }
  if(_lazyPending){
    // Evita desenhar o painel com listas vazias (divisoes por zero, "NaN%")
    // enquanto orders/customers/news ainda estao chegando.
    var _lazyFailed=_lazy.some(function(k){return DB.dataFailed(k);});
    el.innerHTML=_lazyFailed
      ? '<div class="p-4 md:p-8 fade-in"><div class="bg-white rounded-2xl border border-red-100 p-12 text-center text-gray-500"><i class="fas fa-triangle-exclamation text-3xl text-red-400 mb-3"></i><p class="font-medium">N\u00e3o foi poss\u00edvel carregar os dados agora.</p><button onclick="renderAdminSection()" class="mt-4 bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium">Tentar novamente</button></div></div>'
      : '<div class="p-4 md:p-8 fade-in"><div class="bg-white rounded-2xl border border-green-100 p-12 text-center text-gray-500"><i class="fas fa-spinner fa-spin text-3xl text-green-500 mb-3"></i><p class="font-medium">Carregando dados...</p></div></div>';
  }else{
    switch(State.adminSection){
      case 'dashboard':el.innerHTML=renderDashboard();initDashboardCharts();break;
      case 'products':el.innerHTML=renderAdminProducts();break;
      case 'product-form':el.innerHTML=renderProductForm(State.editProductId);initProductImages(State.editProductId);break;
      case 'orders':el.innerHTML=renderAdminOrders();break;
      case 'customers':el.innerHTML=renderAdminCustomers();break;
      case 'categories':el.innerHTML=renderAdminCategories();break;
      case 'promos':el.innerHTML=renderAdminPromos();initPromoForm();resolveIdbMedia(el);break;
      case 'bombastico':el.innerHTML=(typeof renderBombasticoAdmin==='function'?renderBombasticoAdmin():'<div class="p-8 text-center text-gray-500">N\u00e3o foi poss\u00edvel carregar o Bomb\u00e1stico. Recarregue a p\u00e1gina.</div>');break;
      case 'highlights':el.innerHTML=renderAdminHighlights();initHighlightForm();resolveIdbMedia(el);break;
      case 'copilot':el.innerHTML=renderCopilotPage();initCopilotChart();break;
      case 'whatsapp':el.innerHTML=renderAdminWhatsApp();break;
      case 'news':el.innerHTML=renderAdminNews();resolveIdbMedia(el);break;
      case 'news-form':el.innerHTML=renderNewsForm(State.editNewsId);initNewsForm(State.editNewsId);resolveIdbMedia(el);break;
      case 'testimonials':el.innerHTML=renderAdminTestimonials();break;
    }
  }
  document.querySelectorAll('.admin-link').forEach(function(el){
    const key=el.id?el.id.replace('nav-',''):'';
    el.classList.toggle('bg-green-800',key===State.adminSection);
    el.classList.toggle('text-white',key===State.adminSection);
  });
}

function switchAdminSection(s){
  const u=DB.currentUser();
  if(u.role==='seller'&&s!=='products'){showToast('Sem permissao','error');return}
  State.adminSection=s;State.editProductId=null;renderAdminSection();
  try{ appPushState(); }catch(e){}
}

// ============================================================
// ADMIN: DASHBOARD (Analise de interesse e decisao)
// ============================================================
function deltaChip(dv){
  if(dv===null||dv===undefined)return'<span class="text-xs text-gray-400">sem base anterior</span>';
  var up=dv>=0;
  return'<span class="text-xs font-semibold px-2 py-0.5 rounded-full '+(up?'bg-green-100 text-green-700':'bg-red-100 text-red-600')+'">'+
    (up?'<i class="fas fa-arrow-up mr-0.5"></i>':'<i class="fas fa-arrow-down mr-0.5"></i>')+Math.abs(dv)+'% vs anterior</span>';
}

var _dbData=null;

function renderDashboard(){
  var rng=State.analyticsRange||30;
  var ev=DB.events()||[];
  var viewsResetAt=0;
  try{ viewsResetAt=DB.viewsResetAt()||0; }catch(e){}
  var now=Date.now();
  var curCut=rng?now-rng*86400000:0;
  var cur=ev.filter(function(e){return e.ts>=curCut});
  var prev=rng?ev.filter(function(e){return e.ts>=now-rng*2*86400000&&e.ts<curCut}):[];

  var curI=cur.length,preI=prev.length;
  var curW=anCount(cur,'whatsapp'),preW=anCount(prev,'whatsapp');
  var sEv=cur.filter(function(e){return e.type==='search'});
  var sTerms=anGroupCount(sEv,function(e){return e.term||''}).slice(0,12);
  // Visualizacoes de produto respeitam o marco de reset: o dashboard mostra
  // apenas as views posteriores a ele. Os demais eventos continuam normais.
  var vCut=viewsResetAt?Math.max(curCut,viewsResetAt):curCut;
  var vEv=ev.filter(function(e){return e.type==='product_view'&&e.ts>=vCut});
  var vIds={};vEv.forEach(function(e){if(e.productId&&!vIds[e.productId])vIds[e.productId]=1});
  var cEv=cur.filter(function(e){return e.type==='contact'});
  var pvEv=cur.filter(function(e){return e.type==='page_view'});
  var fltEv=cur.filter(function(e){return e.type==='filter'});
  var dI=pctDelta(curI,preI),dW=pctDelta(curW,preW);
  var lowStock=DB.products().filter(function(p){return p.stock<=3&&p.active}).length;
  var activeCount=DB.products().filter(function(p){return p.active}).length;

  var prodById={};DB.products().forEach(function(p){prodById[p.id]=p});
  var viewByProd={};vEv.forEach(function(e){if(e.productId)viewByProd[e.productId]=(viewByProd[e.productId]||0)+1});
  var waByProd={};cur.forEach(function(e){if(e.type==='whatsapp'&&e.productId)waByProd[e.productId]=(waByProd[e.productId]||0)+1});
  var topProds=Object.keys(viewByProd).map(function(id){return{id:id,views:viewByProd[id],wa:waByProd[id]||0}})
    .sort(function(a,b){return b.views-a.views}).slice(0,8);

  var brandCount={};
  cur.forEach(function(e){
    var b=(e.brand)||(e.type==='filter'&&e.kind==='brand'?e.value:null);
    if(b)brandCount[b]=(brandCount[b]||0)+1;
  });
  var topBrands=anGroupCount(cur,function(e){
    return((e.brand)||(e.type==='filter'&&e.kind==='brand'?e.value:null))||'';
  }).slice(0,8);

  var topCats=anGroupCount(cur,function(e){
    var c=e.category||(e.type==='filter'&&e.kind==='category'?e.value:null)||(e.type==='contact'?e.interest:null);
    return c||'';
  }).slice(0,8);

  var dowNames=['Domingo','Segunda','Terca','Quarta','Quinta','Sexta','Sabado'];
  var dowCounts=[0,0,0,0,0,0,0];
  cur.forEach(function(e){dowCounts[new Date(e.ts).getDay()]++});
  var bestDay=-1;
  for(var d=0;d<7;d++){if(bestDay<0||dowCounts[d]>dowCounts[bestDay])bestDay=d}

  var prodNames=DB.products();
  function termHasMatch(t){
    var x=String(t).toLowerCase();
    return prodNames.some(function(p){
      return([p.name,p.description,p.category,p.brand,p.species,p.sku,(p.tags||[]).join(' ')].join(' ').toLowerCase().indexOf(x)>=0);
    });
  }
  var unmatchedTerms=sTerms.filter(function(r){return!termHasMatch(r[0])});

  var avgViews=Math.round(vEv.length/Math.max(1,Object.keys(vIds).length));
  var lowConv=Object.keys(viewByProd).map(function(id){
    return{id:id,views:viewByProd[id],wa:waByProd[id]||0}
  }).filter(function(x){return x.views>=avgViews&&x.views>=4&&x.wa===0}).slice(0,3);

  var insights=[];
  if(curI>0){
    insights.push({icon:'fa-calendar-check',color:'bg-violet-100 text-violet-600',title:'Melhor dia para publicar',
      text:''+dowNames[bestDay]+' concentra a maior interacao ('+dowCounts[bestDay]+' eventos). Publique ofertas e atualizacoes no catalogo proximo deste dia.',
      action:"switchAdminSection('promos')",actionLabel:'Planejar ofertas'});
    if(curW>0)insights.push({icon:'fa-bullhorn',color:'bg-amber-100 text-amber-600',title:'Consultas em alta',
      text:curW+' clientes pediram condicoes pelo WhatsApp. Taxa de conversao de visualizacao: '+anPct(curW,vEv.length)+'. Responda rapido para nao perder vendas.'});
    if(sTerms.length)insights.push({icon:'fa-search',color:'bg-blue-100 text-blue-600',title:'Top busca: "'+sTerms[0][0]+'"',
      text:'Termo pesquisado '+sTerms[0][1]+'x. Confira se os produtos correspondentes estao bem posicionados e em destaque no catalogo.',
      action:"switchAdminSection('products')",actionLabel:'Revisar produtos'});
    if(unmatchedTerms.length)insights.push({icon:'fa-exclamation-triangle',color:'bg-orange-100 text-orange-600',title:'Demanda sem produto',
      text:'O termo "'+unmatchedTerms[0][0]+'" nao encontrou resultado no catalogo ('+unmatchedTerms[0][1]+' buscas). Avalie adicionar um produto ou sinonimo.',
      action:'startProductForm(null)',actionLabel:'Cadastrar produto'});
    if(topCats.length)insights.push({icon:'fa-layer-group',color:'bg-teal-100 text-teal-600',title:'Categoria de maior interesse',
      text:'"'+topCats[0][0]+'" responde por '+topCats[0][1]+' interacoes. Concentre vitrines, destaques e ofertas nesta categoria.',
      action:"switchAdminSection('products')",actionLabel:'Ver categoria'});
    if(topBrands.length)insights.push({icon:'fa-tag',color:'bg-emerald-100 text-emerald-600',title:'Marca de maior interesse',
      text:topBrands[0][0]+' lidera em interesse ('+topBrands[0][1]+' eventos). Use-a em campanhas e negocie melhores condicoes com o fornecedor.',
      action:"switchAdminSection('promos')",actionLabel:'Criar promocao'});
    if(curI>=20&&vEv.length>0){var funnelPct=Math.round((curW+cEv.length)/vEv.length*100);
      insights.push({icon:'fa-filter',color:'bg-cyan-100 text-cyan-600',title:'Conversao do funil',
        text:'De cada 100 produtos vistos, '+funnelPct+' viram consulta. '+(funnelPct<30?'Revise descricao, fotos e precos dos produtos mais vistos.':'Atencao: manter resposta rapida no WhatsApp e decisivo para fechar essas vendas.')});
    }
    if(lowConv.length)insights.push({icon:'fa-eye-slash',color:'bg-red-100 text-red-600',title:'Produto visto e nao consultado',
      text:'"'+(prodById[lowConv[0].id]?prodById[lowConv[0].id].name.slice(0,30):lowConv[0].id)+'" tem '+lowConv[0].views+' visualizacoes e 0 consultas. Revise descricao, fotos ou posicao.',
      action:"startProductForm('"+lowConv[0].id+"')",actionLabel:'Revisar produto'});
    if(lowStock>0)insights.push({icon:'fa-exclamation-circle',color:'bg-red-100 text-red-600',title:'Estoque baixo',
      text:lowStock+' produtos acabando, verifique reposicao na aba Produtos.',
      action:"switchAdminSection('products')",actionLabel:'Repor estoque'});
  } else {
    insights.push({icon:'fa-info-circle',color:'bg-green-100 text-green-600',title:'Aguardando dados reais',
      text:'Nenhuma interacao registrada no periodo. Navegue pelo site publico (buscas, produtos, WhatsApp) para coletar dados reais de interesse.'});
  }

  var funnel=[
    {label:'Visitas ao catalogo',n:pvEv.length},
    {label:'Produtos vistos',n:vEv.length},
    {label:'Consultas (WhatsApp)',n:curW+cEv.length}
  ];

  _dbData={
    rng:rng,cur:cur,prev:prev,
    dowNames:dowNames,dowCounts:dowCounts,
    topProds:topProds,prodById:prodById,
    topBrands:topBrands,topCats:topCats,
    sTerms:sTerms,unmatched:unmatchedTerms,
    typeCounts:[
      {k:'Visitas',v:pvEv.length},{k:'Views de produto',v:vEv.length},
      {k:'Buscas',v:sEv.length},{k:'Consultas',v:curW},
      {k:'Contato',v:cEv.length},
      {k:'Filtros',v:fltEv.length}
    ],
    funnel:funnel,curI:curI
  };

  var ranges=['7','30','0'];
  function rangeBut(n){
    return'<button onclick="setDashboardRange('+n+')" class="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors '+
      (String(State.analyticsRange||30)===String(n)?'bg-green-900 text-white':'bg-white text-gray-600 hover:bg-green-50 border border-green-200')+'">'+
      (n==='0'?'Tudo':n+' dias')+'</button>';
  }

  var periodLabel=rng?(rng===7?'ultimos 7 dias':'ultimos 30 dias'):'todo o periodo';
  var cards=[
    {icon:'fa-fire',color:'bg-green-100 text-green-700',val:curI,label:'Interacoes',sub:curW+' consultas · '+sEv.length+' buscas',chip:deltaChip(dI)},
    {icon:'fab fa-whatsapp',color:'bg-emerald-100 text-emerald-700',val:curW,label:'Consultas WhatsApp',sub:'conversao: '+anPct(curW,vEv.length)+' das views',chip:deltaChip(dW),report:true},
    {icon:'fa-search',color:'bg-blue-100 text-blue-700',val:sEv.length,label:'Pesquisas realizadas',sub:Object.keys(sTerms).length>0?(sTerms.length+' termos mais buscados'):'nenhuma no periodo',chip:''},
    {icon:'fa-eye',color:'bg-violet-100 text-violet-700',val:vEv.length,label:'Produtos visualizados',sub:Object.keys(vIds).length+' produtos unicos',chip:''}
  ];

  return'<div class="p-4 md:p-8 fade-in">'+
    '<div class="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">'+
      '<div><h1 class="text-xl md:text-2xl font-bold text-gray-900">Dashboard de Interesse</h1>'+
        '<p class="text-gray-400 text-xs md:text-sm">Decisoes sobre produtos, marcas e ofertas baseadas em dados reais de navegacao &mdash; '+periodLabel+'</p>'+
        (viewsResetAt?'<p class="text-xs text-amber-600 mt-1"><i class="fas fa-fire mr-1"></i>Visualiza\u00e7\u00f5es de produtos contadas desde '+new Date(viewsResetAt).toLocaleString('pt-BR')+'.</p>':'')+'</div>'+
      '<div class="flex items-center gap-2 flex-wrap">'+
        '<div class="flex bg-gray-100 rounded-xl p-1">'+ranges.map(rangeBut).join('')+'</div>'+
        '<button onclick="resetTopViewed()" title="Resetar a contagem dos produtos mais visualizados (nao apaga produtos nem historico)" class="h-9 px-3 flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white text-gray-400 hover:text-amber-600 hover:border-amber-200 transition-colors text-xs font-medium"><i class="fas fa-fire text-sm"></i><span class="hidden sm:inline">Resetar mais vistos</span></button>'+
        '<button onclick="exportAnalytics()" title="Baixar historico de analises (backup JSON)" class="w-9 h-9 flex items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-400 hover:text-green-600 hover:border-green-200 transition-colors"><i class="fas fa-download text-sm"></i></button>'+
        '<button onclick="resetAnalytics()" title="Zerar contador (arquiva o historico e reinicia a contagem p/ nova campanha)" class="w-9 h-9 flex items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-400 hover:text-red-500 hover:border-red-200 transition-colors"><i class="fas fa-trash-alt text-sm"></i></button>'+
      '</div>'+
    '</div>'+

    (curI===0?'<div class="mb-6 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl px-5 py-4 text-sm"><i class="fas fa-info-circle mr-2"></i>Nenhuma interacao no periodo. Navegue pelo site publico (buscas, produtos, WhatsApp) para coletar dados de interesse.</div>':'')+

    '<div class="dashboard-cards grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5 mb-8">'+
      cards.map(function(k){
        var isReport=!!k.report;
        var tag=isReport?'button':'div';
        var attrs=isReport?' type="button" onclick="openWhatsAppReport()" title="Ver relatorio de consultas WhatsApp do periodo" aria-haspopup="dialog"':'';
        var cls='bg-white rounded-2xl p-5 shadow-sm border border-gray-100'+(isReport?' relative w-full text-left cursor-pointer transition-all hover:border-green-300 hover:shadow-md':'');
        return '<'+tag+attrs+' class="'+cls+'">'+
          '<div class="flex items-center justify-between mb-3"><div class="w-10 h-10 '+k.color+' rounded-xl flex items-center justify-center"><i class="fas '+k.icon+'"></i></div>'+k.chip+'</div>'+
          '<div class="text-2xl font-bold text-gray-900 mb-0.5">'+k.val+'</div>'+
          '<div class="text-sm font-medium text-gray-700">'+k.label+'</div>'+
          '<div class="text-xs text-gray-400">'+k.sub+'</div>'+
          (isReport?'<span class="absolute right-4 text-green-600" style="bottom:1.25rem" aria-hidden="true"><i class="fas fa-arrow-right text-xs"></i></span>':'')+
        '</'+tag+'>';
      }).join('')+
    '</div>'+

    '<div class="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 mb-8">'+
      '<div class="md:col-span-2 bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100">'+
        '<h3 class="font-bold text-gray-800 mb-1 text-sm md:text-base">Interacoes por dia</h3>'+
        '<p class="text-xs text-gray-400 mb-4">Comparativo com o periodo anterior (identifica tendencia)</p>'+
        '<div class="h-48 md:h-64"><canvas id="d-daily"></canvas></div>'+
      '</div>'+
      '<div class="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100">'+
        '<h3 class="font-bold text-gray-800 mb-4 text-sm md:text-base">O que gera o interesse</h3>'+
        '<div class="h-48 md:h-64"><canvas id="d-type"></canvas></div>'+
      '</div>'+
    '</div>'+

    '<div class="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 mb-8">'+
      '<div class="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100">'+
        '<h3 class="font-bold text-gray-800 mb-1 text-sm md:text-base">Dias da semana com mais interacao</h3>'+
        '<p class="text-xs text-gray-400 mb-4">Melhor momento para ofertas e publicacoes</p>'+
        '<div class="h-48 md:h-64"><canvas id="d-dow"></canvas></div>'+
      '</div>'+
      '<div class="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100">'+
        '<h3 class="font-bold text-gray-800 mb-1 text-sm md:text-base">Produtos mais visualizados</h3>'+
        '<p class="text-xs text-gray-400 mb-4">Views e consultas por produto</p>'+
        '<div class="h-48 md:h-64"><canvas id="d-prods"></canvas></div>'+
      '</div>'+
    '</div>'+

    '<div class="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 mb-8">'+
      '<div class="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100">'+
        '<h3 class="font-bold text-gray-800 mb-1 text-sm md:text-base">Marcas de maior interesse</h3>'+
        '<p class="text-xs text-gray-400 mb-4">Views, buscas e consultas por marca</p>'+
        '<div class="h-48 md:h-64"><canvas id="d-brands"></canvas></div>'+
      '</div>'+
      '<div class="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100">'+
        '<h3 class="font-bold text-gray-800 mb-1 text-sm md:text-base">Categorias com mais interesse</h3>'+
        '<p class="text-xs text-gray-400 mb-4">Onde concentrar esforco de ofertas</p>'+
        '<div class="h-48 md:h-64"><canvas id="d-cats"></canvas></div>'+
      '</div>'+
    '</div>'+

    '<div class="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 mb-8">'+
      '<div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">'+
        '<div class="flex items-center justify-between mb-4"><h3 class="font-bold text-gray-800">Termos de pesquisa mais buscados</h3>'+
        '<span class="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">'+sEv.length+' buscas</span></div>'+
        (sTerms.length===0?'<div class="text-center py-10 text-gray-400 text-sm">Nenhuma busca registrada no periodo.</div>':
        '<div class="space-y-2 mb-4">'+
          sTerms.slice(0,10).map(function(r){
            var ok=termHasMatch(r[0]);
            return'<div class="flex items-center justify-between py-2 px-3 rounded-xl border '+(ok?'border-green-100 bg-green-50/40':'border-amber-100 bg-amber-50/40')+'">'+
              '<div class="flex items-center gap-2 min-w-0">'+
                '<i class="fas fa-search text-xs '+(ok?'text-green-500':'text-amber-500')+'"></i>'+
                '<span class="text-sm font-medium text-gray-800 truncate">'+r[0]+'</span>'+
              '</div>'+
              '<div class="flex items-center gap-2 flex-shrink-0">'+
                '<span class="text-sm font-bold text-gray-700">'+r[1]+'x</span>'+
                '<span class="text-xs px-2 py-0.5 rounded-full '+(ok?'bg-green-100 text-green-700':'bg-amber-100 text-amber-700')+'">'+(ok?'Encontrado':'Sem match')+'</span>'+
              '</div>'+
            '</div>'
          }).join('')+
        '</div>')+
        '<div class="flex items-center justify-between py-3 px-4 rounded-2xl bg-gradient-to-r from-green-900 to-emerald-800 text-white">'+
          '<div class="text-sm"><strong>Funil de interesse</strong><br><span class="text-green-200 text-xs">Catalogo &gt; Produto &gt; Consulta</span></div>'+
          '<div class="grid grid-cols-3 gap-3 text-center">'+
            funnel.map(function(f,i){return'<div><div class="text-lg font-bold">'+f.n+'</div>'+
              '<div class="text-[10px] text-green-200 uppercase tracking-wide">'+(i<funnel.length-1?anPct(funnel[i+1].n,f.n)+' &darr;':'')+'</div></div>'
            }).join('')+
          '</div>'+
        '</div>'+
      '</div>'+

      '<div class="space-y-6">'+
        '<div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">'+
          '<h3 class="font-bold text-gray-800 mb-4"><i class="fas fa-lightbulb text-amber-500 mr-2"></i>Insights &amp; Acoes sugeridas</h3>'+
          '<div class="space-y-3">'+
            insights.slice(0,6).map(function(inp){return'<div class="flex gap-3 p-3 rounded-xl border border-gray-100 bg-gray-50/60">'+
              '<div class="w-9 h-9 '+inp.color+' rounded-lg flex items-center justify-center flex-shrink-0"><i class="fas '+inp.icon+'"></i></div>'+
              '<div class="min-w-0">'+
                '<div class="text-sm font-semibold text-gray-800 mb-0.5">'+inp.title+'</div>'+
                '<div class="text-xs text-gray-500 leading-relaxed">'+inp.text+'</div>'+
                (inp.action?'<button onclick="'+inp.action+'" class="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold bg-green-700 hover:bg-green-600 text-white px-3 py-1.5 rounded-lg transition-colors"><i class="fas fa-arrow-right text-[10px]"></i>'+inp.actionLabel+'</button>':'')+
              '</div>'+
            '</div>'}).join('')+
          '</div>'+
        '</div>'+
      '</div>'+
    '</div>'+
  '</div>';
}

function setDashboardRange(n){
  closeWhatsAppReport();
  State.analyticsRange=parseInt(n)||0;
  renderAdminSection();
}

// ============================================================
// ADMIN: RELATORIO DE CONSULTAS WHATSAPP (modal do dashboard)
// ============================================================
// Usa exatamente o mesmo filtro do card "Consultas WhatsApp": eventos do tipo
// whatsapp dentro da janela de State.analyticsRange. Nao inclui todo o
// historico nem os demais botoes de WhatsApp que nao passam por orderWhatsApp.
function waReportDateParts(ts){
  try{
    var d=new Date(ts);
    return {
      date:d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'}),
      time:d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
    };
  }catch(e){
    return {date:'&mdash;',time:''};
  }
}

function closeWhatsAppReport(){
  var modal=document.getElementById('wa-report-modal');
  if(!modal)return;
  modal.remove();
  document.body.style.overflow='';
  document.removeEventListener('keydown',waReportKeydown);
}

function waReportKeydown(e){
  if(e.key==='Escape')closeWhatsAppReport();
}

function openWhatsAppReport(){
  closeWhatsAppReport();
  var rng=State.analyticsRange||30;
  var periodLabel=rng?(rng===7?'ultimos 7 dias':'ultimos 30 dias'):'todo o periodo';
  var footerNote=rng?'Mesmo periodo do card do dashboard &mdash; nao inclui todo o historico.':'Todo o historico disponivel no momento.';
  var cut=rng?Date.now()-rng*86400000:0;
  var ev=[];
  try{ev=(DB.events()||[]).filter(function(e){return e.type==='whatsapp'&&e.ts>=cut});}catch(e){}
  ev.sort(function(a,b){return (b.ts||0)-(a.ts||0)});

  var prodById={};
  try{DB.products().forEach(function(p){prodById[p.id]=p});}catch(e){}

  var seen={},unique=0;
  ev.forEach(function(e){
    var key=e.productId||e.name||'';
    if(key&&!seen[key]){seen[key]=1;unique++;}
  });

  var rows=ev.map(function(e){
    var p=e.productId?prodById[e.productId]:null;
    var name=e.name||(p&&p.name)||'Produto nao informado';
    var brand=e.brand||(p&&p.brand)||'';
    var category=e.category||(p&&p.category)||'';
    var dt=waReportDateParts(e.ts);
    return '<tr class="border-b border-gray-50 hover:bg-green-50/30 transition-colors">'+
      '<td class="px-2 md:px-5 py-3 text-xs md:text-sm text-gray-600 whitespace-nowrap">'+
        '<span class="hidden md:block">'+dt.date+', '+dt.time+'</span>'+
        '<span class="block md:hidden">'+dt.date+'<span class="block text-gray-400">'+dt.time+'</span></span>'+
      '</td>'+
      '<td class="px-2 md:px-5 py-3 text-xs md:text-sm font-medium text-gray-800" style="overflow-wrap:anywhere">'+esc(name)+'</td>'+
      '<td class="px-2 md:px-5 py-3 text-xs md:text-sm text-gray-600" style="overflow-wrap:anywhere">'+(brand?esc(brand):'<span class="text-gray-300">&mdash;</span>')+'</td>'+
      '<td class="px-2 md:px-5 py-3 text-xs md:text-sm text-gray-600" style="overflow-wrap:anywhere">'+(category?esc(category):'<span class="text-gray-300">&mdash;</span>')+'</td>'+
    '</tr>';
  }).join('');

  var html='<div id="wa-report-modal" class="fixed inset-0 flex items-center justify-center p-4" style="z-index:10000" role="dialog" aria-modal="true" aria-labelledby="wa-report-title">'+
    '<div class="absolute inset-0 bg-black/50" onclick="closeWhatsAppReport()"></div>'+
    '<div class="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl flex flex-col overflow-hidden" style="max-height:90vh">'+
      '<div class="flex items-start justify-between gap-4 px-5 md:px-6 py-4 border-b border-gray-100">'+
        '<div class="flex items-start gap-3 min-w-0">'+
          '<div class="w-10 h-10 bg-emerald-100 text-emerald-700 rounded-xl flex items-center justify-center flex-shrink-0"><i class="fab fa-whatsapp"></i></div>'+
          '<div class="min-w-0">'+
            '<h2 id="wa-report-title" class="text-lg font-bold text-gray-900">Consultas WhatsApp</h2>'+
            '<p class="text-xs text-gray-400 mt-1">Cliques que abriram o WhatsApp a partir de um produto &mdash; '+periodLabel+'</p>'+
          '</div>'+
        '</div>'+
        '<button type="button" onclick="closeWhatsAppReport()" aria-label="Fechar relatorio" class="w-9 h-9 flex items-center justify-center rounded-xl text-gray-400 hover:text-gray-700 transition-colors flex-shrink-0"><i class="fas fa-times"></i></button>'+
      '</div>'+
      '<div class="px-5 md:px-6 py-4 bg-green-50 border-b border-green-100 flex flex-wrap items-center gap-4 md:gap-6">'+
        '<div><div class="text-2xl font-bold text-green-800">'+ev.length+'</div><div class="text-xs text-gray-500">'+(ev.length===1?'consulta no periodo':'consultas no periodo')+'</div></div>'+
        '<div><div class="text-2xl font-bold text-green-800">'+unique+'</div><div class="text-xs text-gray-500">'+(unique===1?'produto diferente':'produtos diferentes')+'</div></div>'+
        '<div class="ml-auto text-xs text-gray-500"><i class="fas fa-calendar-alt text-green-600 mr-1"></i>'+periodLabel.charAt(0).toUpperCase()+periodLabel.slice(1)+'</div>'+
      '</div>'+
      (ev.length===0?
        '<div class="px-5 py-12 text-center text-gray-400 text-sm"><i class="fas fa-inbox text-3xl text-green-200 mb-3 block"></i>Nenhuma consulta WhatsApp no periodo selecionado.</div>'
      :
        '<div class="overflow-y-auto" style="flex:1 1 auto;min-height:0;overflow:auto">'+
          '<table class="w-full">'+
            '<thead class="bg-gray-50 border-b border-gray-100 sticky top-0 z-10">'+
              '<tr>'+
                '<th class="px-2 md:px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase" style="width:24%">Data/Hora</th>'+
                '<th class="px-2 md:px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase" style="width:36%">Produto</th>'+
                '<th class="px-2 md:px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase" style="width:20%">Marca</th>'+
                '<th class="px-2 md:px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase" style="width:20%">Categoria</th>'+
              '</tr>'+
            '</thead>'+
            '<tbody>'+rows+'</tbody>'+
          '</table>'+
        '</div>'
      )+
      '<div class="px-5 md:px-6 py-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-400">'+
        '<span>'+footerNote+'</span>'+
        '<button type="button" onclick="closeWhatsAppReport()" class="font-semibold text-green-700 hover:text-green-800">Fechar</button>'+
      '</div>'+
    '</div>'+
  '</div>';

  document.body.insertAdjacentHTML('beforeend',html);
  document.body.style.overflow='hidden';
  document.addEventListener('keydown',waReportKeydown);
  var closeBtn=document.querySelector('#wa-report-modal button');
  if(closeBtn)closeBtn.focus();
}

// Reset LOGICO do ranking "mais visualizados". Grava apenas um marco na raiz
// do documento products_meta. Nenhum produto e apagado/alterado e nenhum
// evento e removido: o historico continua no Firebase; apenas as visualizacoes
// anteriores ao marco deixam de entrar no ranking e no dashboard.
async function resetTopViewed(){
  var u=DB.currentUser();
  if(!u||u.role!=='admin'){ showToast('Sem permissao','error'); return; }
  if(!confirm('Resetar a contagem dos produtos mais visualizados?\n\nNenhum produto cadastrado sera apagado e o historico de eventos sera mantido. A partir de agora, apenas as novas visualizacoes entram no ranking do catalogo e no dashboard.\n\nDeseja continuar?')) return;
  if(!DB.fire.db){ showToast('Sem conexao com o Firebase. Tente novamente.','error'); return; }
  var ts=Date.now();
  try{
    await DB.fire.db.collection('agrovel_data').doc('products_meta').set({
      viewsResetAt: ts,
      viewsResetAtIso: new Date(ts).toISOString(),
      viewsResetBy: u.email||u.name||u.id||'admin'
    },{merge:true});
    DB._setViewsResetAt(ts);
    renderAdminSection();
    showToast('Contagem de visualizacoes resetada. Nenhum produto foi apagado.','success');
  }catch(e){
    console.error('resetTopViewed',e);
    showToast('Nao foi possivel resetar. Verifique a conexao.','error');
  }
}

async function resetAnalytics(){
  if(!confirm('Zerar o contador para acompanhar uma nova campanha?\n\nO historico atual sera ARQUIVADO em backup (pesquisavel no Firebase) e as contagens voltam a zero.'))return;
  try{
    var ev=(DB.events()||[]).slice();
    var resetAt=Date.now();
    var u=DB.currentUser();
    // O reset geral tambem zera o ranking de visualizados. Gravamos o marco
    // ANTES de apagar os eventos: se a escrita falhar, nada e removido.
    if(DB.fire.db){
      await DB.fire.db.collection('agrovel_data').doc('products_meta').set({
        viewsResetAt: resetAt,
        viewsResetAtIso: new Date(resetAt).toISOString(),
        viewsResetBy: (u&&(u.email||u.name||u.id))||'admin'
      },{merge:true});
    }
    DB._setViewsResetAt(resetAt);
    var stamp=new Date().toISOString().replace(/[:.]/g,'-');
    if(DB.fire.db){
      var base=DB.fire.db.collection('agrovel_data').doc('events_archive').collection('resets').doc(stamp);
      var parts=[];for(var i=0;i<ev.length;i+=1000)parts.push(ev.slice(i,i+1000));
      await Promise.all(parts.map(function(part,idx){
        return base.collection('partes').doc('p'+(idx+1)).set({events:part});
      }));
      await base.set({resetAt:new Date().toISOString(),count:ev.length,parts:parts.length,viewsResetAt:resetAt});
      DB._clearEventsMemo();
      var col=DB.fire.db.collection('agrovel_data').doc('events').collection('items');
      var snap=await col.get();
      var ids=snap.docs.map(function(d){return d.id});
      for(var k=0;k<ids.length;k+=450){
        var b=DB.fire.db.batch();
        ids.slice(k,k+450).forEach(function(id){b.delete(col.doc(id))});
        await b.commit();
      }
    }else{
      DB._clearEventsMemo();
    }
    renderAdminSection();
    showToast('Contador zerado. Historico arquivado em backup ('+(ev.length||0)+' eventos).','warn');
  }catch(e){
    console.error('resetAnalytics',e);
    showToast('Nao foi possivel zerar. Verifique a conexao.','error');
  }
}

function exportAnalytics(){
  try{
    var ev=DB.events()||[];
    var name='agrovel-analytics-'+new Date().toISOString().slice(0,10)+'.json';
    var blob=new Blob([JSON.stringify({exportedAt:new Date().toISOString(),count:ev.length,events:ev},null,2)],{type:'application/json'});
    var url=URL.createObjectURL(blob);
    var a=document.createElement('a');
    a.href=url;a.download=name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function(){document.body.removeChild(a);URL.revokeObjectURL(url)},100);
    showToast('Historico baixado ('+ev.length+' eventos) GRAVADO com sucesso','success');
  }catch(e){ showToast('Falha ao exportar dados','error'); }
}

var _chartJSPromise=null;
function ensureChartJS(){
  if(typeof Chart!=='undefined') return Promise.resolve();
  if(!_chartJSPromise){
    _chartJSPromise=new Promise(function(resolve,reject){
      var s=document.createElement('script');
      s.src='https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js';
      s.onload=function(){resolve();};
      s.onerror=function(){reject(new Error('Chart.js load failed'));};
      document.head.appendChild(s);
    });
  }
  return _chartJSPromise;
}

function initDashboardCharts(){
  if(!_dbData)return;
  ensureChartJS().then(function(){
  var DBG=_dbData;
  var PAL=['#059669','#f59e0b','#3b82f6','#8b5cf6','#10b981','#ef4444','#14b8a6','#ec4899'];

  var c1=document.getElementById('d-daily');
  if(c1){
    var days=DBG.rng?DBG.rng:30;
    if(days>45)days=30;
    if(!DBG.rng&&DBG.cur.length){
      var minTs=Math.min.apply(null,DBG.cur.map(function(e){return e.ts}));
      days=Math.max(7,Math.min(60,Math.ceil((Date.now()-minTs)/86400000)));
    }
    var labels=[];var base=new Date();base.setHours(0,0,0,0);
    for(var i=days-1;i>=0;i--){
      var dd=new Date(base.getTime()-i*86400000);
      labels.push(('0'+dd.getDate()).slice(-2)+'/'+('0'+(dd.getMonth()+1)).slice(-2));
    }
    var dataCur=dailyCounts(DBG.cur,base.getTime()-(days-1)*86400000,days);
    var datasets=[{label:'Este periodo',data:dataCur,borderColor:'rgb(5,150,105)',backgroundColor:'rgba(5,150,105,0.12)',borderWidth:2,fill:true,tension:0.35,pointRadius:2}];
    if(DBG.rng&&DBG.prev.length){
      datasets.push({label:'Periodo anterior',data:dailyCounts(DBG.prev,base.getTime()-(days-1)*86400000-DBG.rng*86400000,days),borderColor:'rgba(148,163,184,0.6)',backgroundColor:'rgba(148,163,184,0.06)',borderWidth:2,borderDash:[5,4],fill:false,pointRadius:0});
    }
    new Chart(c1,{type:'line',data:{labels:labels,datasets:datasets},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'top',labels:{font:{size:10},boxWidth:14}}},scales:{y:{beginAtZero:true,ticks:{precision:0}},x:{ticks:{maxTicksLimit:10,font:{size:9}}}}}});
  }

  var c2=document.getElementById('d-type');
  if(c2){
    var tc=DBG.typeCounts.filter(function(x){return x.v>0});
    new Chart(c2,{type:'doughnut',data:{labels:tc.map(function(x){return x.k}),datasets:[{data:tc.map(function(x){return x.v}),backgroundColor:['#10b981','#3b82f6','#f59e0b','#8b5cf6','#ef4444','#14b8a6','#ec4899'],borderWidth:0}]},options:{responsive:true,maintainAspectRatio:false,cutout:'62%',plugins:{legend:{position:'bottom',labels:{font:{size:10},padding:8}}}}});
  }

  var c3=document.getElementById('d-dow');
  if(c3){
    new Chart(c3,{type:'bar',data:{labels:DBG.dowNames,datasets:[{data:DBG.dowCounts,backgroundColor:DBG.dowCounts.map(function(v,i){return i===DBG.dowCounts.indexOf(Math.max.apply(null,DBG.dowCounts))?'rgb(245,158,11)':'rgba(5,150,105,0.55)'}),borderRadius:6}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{precision:0}},x:{ticks:{font:{size:9}}}}}});
  }

  var c4=document.getElementById('d-prods');
  if(c4){
    var names=DBG.topProds.map(function(x){var p=DBG.prodById[x.id];return(p?p.name.slice(0,26):x.id)});
    var data=DBG.topProds.map(function(x){return x.views});
    var waData=DBG.topProds.map(function(x){return x.wa});
    new Chart(c4,{type:'bar',data:{labels:names.reverse(),datasets:[
      {label:'Views',data:data.slice().reverse(),backgroundColor:'rgba(5,150,105,0.75)',borderRadius:5},
      {label:'Consultas',data:waData.slice().reverse(),backgroundColor:'rgba(245,158,11,0.8)',borderRadius:5}
    ]},options:{responsive:true,maintainAspectRatio:false,indexAxis:'y',plugins:{legend:{position:'top',labels:{font:{size:10},boxWidth:14}}},scales:{x:{beginAtZero:true,ticks:{precision:0}},y:{ticks:{font:{size:9}}}}}});
  }

  var c5=document.getElementById('d-brands');
  if(c5){
    var bl=DBG.topBrands.slice(0,8).reverse();
    new Chart(c5,{type:'bar',data:{labels:bl.map(function(r){return r[0].slice(0,22)}),datasets:[{data:bl.map(function(r){return r[1]}),backgroundColor:['#059669','#f59e0b','#3b82f6','#8b5cf6','#10b981','#ef4444','#14b8a6','#ec4899'].slice(0,bl.length),borderRadius:5}]},options:{responsive:true,maintainAspectRatio:false,indexAxis:'y',plugins:{legend:{display:false}},scales:{x:{beginAtZero:true,ticks:{precision:0}},y:{ticks:{font:{size:9}}}}}});
  }

  var c6=document.getElementById('d-cats');
  if(c6){
    var cl=DBG.topCats.slice(0,8).reverse();
    new Chart(c6,{type:'bar',data:{labels:cl.map(function(r){return r[0]}),datasets:[{data:cl.map(function(r){return r[1]}),backgroundColor:'rgba(5,150,105,0.65)',borderRadius:5}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{precision:0}},x:{ticks:{maxTicksLimit:8,font:{size:9},autoSkip:true}}}}});
  }
  }).catch(function(e){console.error('Chart.js dashboard',e)});
}

// ============================================================
// ADMIN: PRODUCTS
// ============================================================
function adminProductRowHTML(p){
  const u=DB.currentUser();
  return'<tr class="border-b border-gray-50 hover:bg-green-50/30 transition-colors" data-pid="'+p.id+'" data-name="'+p.name.toLowerCase()+'" data-category="'+p.category+'">'+
    '<td class="px-5 py-4"><div class="flex items-center gap-3">'+
      '<div class="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">'+thumbImg(productCardImgSrc(p),p,0,p.name)+'</div>'+
      '<div><div class="font-medium text-gray-900 text-sm">'+p.name+'</div><div class="text-xs text-gray-400">SKU: '+p.sku+'</div></div></div></td>'+
    '<td class="px-5 py-4"><span class="text-xs bg-green-100 text-green-700 px-2.5 py-1 rounded-full font-medium">'+p.category+'</span></td>'+
    '<td class="px-5 py-4"><div class="font-bold text-green-700 text-sm">'+fmt(p.price)+'</div>'+(p.originalPrice?'<div class="text-xs text-gray-400 line-through">'+fmt(p.originalPrice)+'</div>':'')+'</td>'+
    '<td class="px-5 py-4">'+
      '<input type="number" value="'+p.stock+'" min="0" onchange="updateStock(\''+p.id+'\',this.value)" class="w-16 px-2 py-1 border border-gray-200 rounded-lg text-sm focus:border-green-500 outline-none text-center">'+
      (p.stock<=3?'<span class="ml-1 text-xs text-red-500 font-medium">baixo</span>':'')+
    '</td>'+
    '<td class="px-5 py-4">'+
      '<button onclick="toggleProductActive(\''+p.id+'\')" class="text-xs px-3 py-1.5 rounded-full font-medium transition-colors '+(p.active?'bg-green-100 text-green-700 hover:bg-green-200':'bg-red-100 text-red-700 hover:bg-red-200')+'">'+(p.active?'Ativo':'Inativo')+'</button>'+
    '</td>'+
    '<td class="px-5 py-4"><div class="flex items-center justify-center gap-2">'+
      '<button onclick="navigate(\'product\',{productId:\''+p.id+'\'})" title="Ver" class="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"><i class="fas fa-eye text-sm"></i></button>'+
      (u.role==='admin'?'<button onclick="startProductForm(\''+p.id+'\')" title="Editar" class="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 transition-colors"><i class="fas fa-edit text-sm"></i></button>'+
      '<button onclick="deleteProduct(\''+p.id+'\')" title="Excluir" class="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"><i class="fas fa-trash text-sm"></i></button>':'')+
    '</div></td>'+
  '</tr>';
}

function renderAdminProducts(){
  const products=DB.products();
  const u=DB.currentUser();
  return'<div class="p-4 md:p-8 fade-in">'+
    '<div class="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">'+
      '<div><h1 class="text-xl md:text-2xl font-bold text-gray-900">Produtos</h1><p id="admin-products-count" class="text-gray-400 text-sm">'+adminProductsCountText()+'</p></div>'+
      (u.role==='admin'?'<button onclick="startProductForm(null)" class="bg-green-600 hover:bg-green-500 text-white font-bold px-5 py-2.5 rounded-xl transition-colors flex items-center gap-2 text-sm"><i class="fas fa-plus"></i>Novo Produto</button>':'')+
    '</div>'+
    '<div class="flex flex-col sm:flex-row gap-3 mb-5">'+
      '<input id="prod-search" type="text" placeholder="Buscar produto..." oninput="filterAdminProducts(this.value)"'+
        'class="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl focus:border-green-500 outline-none">'+
      '<select id="prod-cat-filter" onchange="filterAdminProducts()" class="px-4 py-2.5 border border-gray-200 rounded-xl focus:border-green-500 outline-none bg-white">'+
        '<option value="">Todas as categorias</option>'+
        getCategories().map(function(c){return '<option>'+c+'</option>'}).join('')+
      '</select>'+
    '</div>'+
    '<div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-x-auto">'+
      '<table class="w-full min-w-[640px]">'+
        '<thead class="bg-gray-50 border-b border-gray-100">'+
          '<tr><th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Produto</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Categoria</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Preco</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Estoque</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>'+
          '<th class="px-5 py-4 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Acoes</th></tr>'+
        '</thead>'+
        '<tbody id="products-tbody">'+
          products.map(adminProductRowHTML).join('')+
        '</tbody>'+
      '</table>'+
    '</div>'+
  '</div>';
}

function adminProductsCountText(){
  return DB.productsMeta().total+(DB.productsComplete()?'':' + carregando')+' produtos cadastrados';
}

// Atualizacao INCREMENTAL da tabela de produtos do admin: enquanto os lotes do
// Firestore chegam em segundo plano, apenas as linhas novas sao anexadas. A
// secao inteira nao e remontada (o que reapontava a animacao fade-in e fazia a
// tela piscar a cada lote).
function syncAdminProducts(){
  const tbody=document.getElementById('products-tbody');
  if(!tbody) return false;
  const products=DB.products();
  const rows=Array.prototype.slice.call(tbody.querySelectorAll('tr[data-pid]'));
  let appendOnly=rows.length<=products.length;
  if(appendOnly){
    for(let i=0;i<rows.length;i++){
      if(rows[i].getAttribute('data-pid')!==String(products[i]&&products[i].id)){appendOnly=false;break;}
    }
  }
  if(appendOnly){
    if(rows.length<products.length){
      tbody.insertAdjacentHTML('beforeend',products.slice(rows.length).map(adminProductRowHTML).join(''));
    }
  }else{
    tbody.innerHTML=products.map(adminProductRowHTML).join('');
  }
  const cnt=document.getElementById('admin-products-count');
  if(cnt) cnt.textContent=adminProductsCountText();
  try{ filterAdminProducts(); }catch(e){}
  return true;
}

function filterAdminProducts(val){
  const search=((val||document.getElementById('prod-search').value)||'').toLowerCase();
  const cat=document.getElementById('prod-cat-filter').value;
  document.querySelectorAll('#products-tbody tr').forEach(function(row){
    const name=row.dataset.name||'';const category=row.dataset.category||'';
    const show=(!search||name.indexOf(search)>=0)&&(!cat||category===cat);
    row.style.display=show?'':'none';
  });
}

function updateStock(id,val){
  const products=DB.products();const p=products.find(function(x){return x.id===id});
  if(p){p.stock=Math.max(0,parseInt(val)||0);DB.setProducts(products);showToast('Estoque atualizado!');}
}

function toggleProductActive(id){
  const products=DB.products();const p=products.find(function(x){return x.id===id});
  if(p){p.active=!p.active;DB.setProducts(products);renderAdminSection();showToast(p.active?'Produto ativado!':'Produto desativado','info');}
}

function deleteProduct(id){
  if(!confirm('Tem certeza que deseja excluir este produto?')) return;
  const products=DB.products().filter(function(x){return x.id!==id});DB.setProducts(products);
  renderAdminSection();showToast('Produto excluido','warn');
}

function startProductForm(id){
  State.adminSection='product-form';State.editProductId=id;
  // Produto pode estar apenas no indice leve (grade): baixa o documento
  // completo antes de abrir o formulario de edicao.
  var p=id?DB.products().find(function(x){return x.id===id}):null;
  if(p&&p._idx){
    showToast('Carregando dados completos do produto...','info');
    try{
      DB._loadProduct(id).then(function(){ renderAdminSection(); }).catch(function(){ renderAdminSection(); });
    }catch(e){ renderAdminSection(); }
    return;
  }
  renderAdminSection()
}

// ============================================================
// ADMIN: CATEGORIES
// ============================================================
function renderAdminCategories(){
  var cats=getCategories();
  var prods=DB.products();
  return'<div class="p-4 md:p-8 fade-in">'+
    '<div class="flex items-center justify-between mb-6">'+
      '<div><h1 class="text-xl md:text-2xl font-bold text-gray-900">Categorias</h1><p class="text-gray-400 text-sm">'+cats.length+' categorias cadastradas</p></div>'+
    '</div>'+
    '<div class="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100 mb-6">'+
      '<h3 class="font-bold text-gray-800 mb-4">'+(State.editingCategory?'Editar Categoria':'Nova Categoria')+'</h3>'+
      '<div class="flex flex-col sm:flex-row gap-3">'+
        '<input id="cat-input" type="text" placeholder="Nome da categoria..." value="'+(State.editingCategory||'')+'"'+
          ' class="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 outline-none"'+
          ' onkeydown="if(event.key===\'Enter\')saveCategory()">'+
        '<button onclick="saveCategory()" class="bg-green-600 hover:bg-green-500 text-white font-bold px-6 py-3 rounded-xl transition-colors flex items-center gap-2">'+
          '<i class="fas '+(State.editingCategory?'fa-save':'fa-plus')+'"></i>'+(State.editingCategory?'Salvar':'Adicionar')+
        '</button>'+
        (State.editingCategory?'<button onclick="cancelEditCategory()" class="px-6 py-3 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-600 font-medium transition-colors">Cancelar</button>':'')+
      '</div>'+
    '</div>'+
    '<div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-x-auto">'+
      '<table class="w-full min-w-[400px]">'+
        '<thead class="bg-gray-50 border-b border-gray-100">'+
          '<tr><th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Categoria</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Produtos</th>'+
          '<th class="px-5 py-4 text-center text-xs font-semibold text-gray-500 uppercase">Acoes</th></tr>'+
        '</thead>'+
        '<tbody>'+
          cats.map(function(c){return '<tr class="border-b border-gray-50 hover:bg-green-50/30 transition-colors">'+
            '<td class="px-5 py-4"><div class="flex items-center gap-3"><div class="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center text-green-700"><i class="fas '+(iconForCat(c))+'"></i></div>'+
              '<span class="font-medium text-gray-900">'+c+'</span></div></td>'+
            '<td class="px-5 py-4"><span class="font-bold text-gray-800">'+prods.filter(function(p){return p.category===c}).length+'</span><span class="text-xs text-gray-400 ml-1">produtos</span></td>'+
            '<td class="px-5 py-4"><div class="flex items-center justify-center gap-2">'+
              '<button onclick="startEditCategory(\''+c+'\')" class="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 transition-colors" title="Editar"><i class="fas fa-edit text-sm"></i></button>'+
              '<button onclick="deleteCategory(\''+c+'\')" class="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Excluir"><i class="fas fa-trash text-sm"></i></button>'+
            '</div></td>'+
          '</tr>'}).join('')+
        '</tbody>'+
      '</table>'+
    '</div>'+
  '</div>';
}

function saveCategory(){
  var input=document.getElementById('cat-input');
  var name=input.value.trim();
  if(!name){showToast('Digite um nome para a categoria','warn');return}
  var cats=getCategories();
  if(State.editingCategory){
    var old=State.editingCategory;
    if(name!==old&&cats.indexOf(name)>=0){showToast('Ja existe uma categoria com este nome','error');return}
    var idx=cats.indexOf(old);
    if(idx>=0) cats[idx]=name;
    var prods=DB.products();
    prods.forEach(function(p){if(p.category===old)p.category=name});
    DB.setProducts(prods);
    if(COPILOT_TEMPLATES[old]){COPILOT_TEMPLATES[name]=COPILOT_TEMPLATES[old];delete COPILOT_TEMPLATES[old]}
    showToast('Categoria renomeada com sucesso!');
    State.editingCategory=null;
  } else {
    if(cats.indexOf(name)>=0){showToast('Ja existe uma categoria com este nome','error');return}
    cats.push(name);
    showToast('Categoria adicionada com sucesso!');
  }
  DB.s('categories',cats);
  renderAdminSection();
  renderCategoryNavs();
}

function startEditCategory(name){
  State.editingCategory=name;
  renderAdminSection();
}

function cancelEditCategory(){
  State.editingCategory=null;
  renderAdminSection();
}

function deleteCategory(name){
  if(!confirm('Tem certeza que deseja excluir a categoria "'+name+'"?')) return;
  var cats=getCategories();
  var prods=DB.products();
  var count=prods.filter(function(p){return p.category===name}).length;
  if(count>0){
    var other=cats.find(function(c){return c!==name});
    if(other){
      prods.forEach(function(p){if(p.category===name)p.category=other});
    } else {
      prods.forEach(function(p){if(p.category===name)p.category=''});
    }
    DB.setProducts(prods);
  }
  DB.s('categories',cats.filter(function(c){return c!==name}));
  delete COPILOT_TEMPLATES[name];
  showToast('Categoria "'+name+'" excluida'+(count>0?'. Produtos reatribuidos.':''),'warn');
  renderAdminSection();
  renderCategoryNavs();
}

// ============================================================
// ADMIN: PROMOCOES (Promo pop-up)
// ============================================================
var _promoImage=null;
var _promoVideo=null;
var _promoDirHandle=null;

var _idbMediaDB=null;
function openMediaDB(cb){
  if(_idbMediaDB){cb(_idbMediaDB);return}
  try{
    var req=indexedDB.open('av_media',1);
    req.onupgradeneeded=function(){var db=req.result;if(!db.objectStoreNames.contains('media'))db.createObjectStore('media',{keyPath:'id'})};
    req.onsuccess=function(){_idbMediaDB=req.result;cb(req.result)};
    req.onerror=function(){cb(null)};
    req.onblocked=function(){cb(null)};
  }catch(e){cb(null)}
}
function storeMediaBlob(blob,type,cb){
  openMediaDB(function(db){
    if(!db){cb(null);return}
    try{
      var id=genId();
      var tx=db.transaction('media','readwrite');
      tx.objectStore('media').put({id:id,type:type||blob.type||'',blob:blob});
      tx.oncomplete=function(){cb('idb:'+id)};
      tx.onerror=function(){cb(null)};
      tx.onabort=function(){cb(null)};
    }catch(e){cb(null)}
  });
}
function loadMediaBlob(ref,cb){
  var id=String(ref||'').indexOf('idb:')===0?ref.slice(4):null;
  if(!id){cb(null);return}
  openMediaDB(function(db){
    if(!db){cb(null);return}
    try{
      var tx=db.transaction('media','readonly');
      var rq=tx.objectStore('media').get(id);
      rq.onsuccess=function(){
        var rec=rq.result;
        if(rec&&rec.blob)cb(URL.createObjectURL(rec.blob));
        else cb(null);
      };
      rq.onerror=function(){cb(null)};
    }catch(e){cb(null)}
  });
}
function deleteMediaBlob(ref){
  var id=String(ref||'').indexOf('idb:')===0?ref.slice(4):null;
  if(!id)return;
  openMediaDB(function(db){
    if(!db)return;
    try{db.transaction('media','readwrite').objectStore('media').delete(id)}catch(e){}
  });
}
function resolveIdbMedia(container){
  if(!container)return;
  container.querySelectorAll('[data-idb]').forEach(function(el){
    var ref=el.getAttribute('data-idb');
    loadMediaBlob(ref,function(url){
      if(url&&el)el.src=url;
    });
  });
}
function ytEmbedId(v){
  var url=String(v||'').replace(/^https?:\/\//,'');
  var m=url.match(/(?:youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})/);
  return m&&m[1]?m[1]:null;
}
function ytEmbedUrl(v){var id=ytEmbedId(v);return id?'https://www.youtube.com/embed/'+id:null}
function ytPoster(id){return'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'}
function ytThumbCard(v){
  var id=ytEmbedId(v);
  if(!id)return'';
  return '<a href="'+String(v)+'" target="_blank" rel="noopener" class="relative w-full h-full block overflow-hidden" title="Assistir no YouTube">'+
    '<img src="'+ytPoster(id)+'" class="w-full h-full object-cover" alt="Assistir no YouTube">'+
    '<div class="absolute inset-0 flex items-center justify-center" style="background:rgba(0,0,0,.25)"><div class="w-16 h-11 rounded-xl bg-red-600 flex items-center justify-center text-white shadow-lg"><i class="fab fa-youtube text-xl"></i></div></div>'+
    '<div class="absolute bottom-2 left-0 right-0 text-center text-xs font-semibold text-white" style="text-shadow:0 1px 3px rgba(0,0,0,.8)">Assistir no YouTube</div>'+
  '</a>';
}
function fbVideoUrl(v){
  var u=String(v||'').replace(/^https?:\/\//,'');
  if(!u||!/^(www\.|m\.|web\.|business\.)?(facebook\.com|fb\.watch)\//.test(u))return null;
  var full=(String(v).indexOf('http')===0)?String(v):'https://'+u;
  return 'https://www.facebook.com/plugins/video.php?href='+encodeURIComponent(full)+'&autoplay=1&mute=1&loop=1&show_text=false&allowfullscreen=true&allowTransparency=true';
}
function fbThumbCard(v){
  if(!fbVideoUrl(v))return'';
  return '<a href="'+String(v)+'" target="_blank" rel="noopener" class="relative w-full h-full block overflow-hidden" title="Abrir v\u00eddeo no Facebook">'+
    '<div class="absolute inset-0" style="background:linear-gradient(135deg,#1877F2 0%,#0C5BC6 55%,#083E91 100%)"></div>'+
    '<div class="absolute inset-0 flex items-center justify-center" style="background:rgba(0,0,0,.15)"><div class="w-14 h-14 rounded-full bg-white flex items-center justify-center shadow-lg"><i class="fab fa-facebook-f text-xl" style="color:#1877F2"></i></div></div>'+
    '<div class="absolute bottom-2 left-0 right-0 text-center text-xs font-semibold text-white" style="text-shadow:0 1px 3px rgba(0,0,0,.8)">Ver v\u00eddeo no Facebook</div>'+
  '</a>';
}
var _ytApiInjected=false;
function ensureYouTubeApi(cb){
  if(window.YT&&window.YT.Player){cb();return}
  if(_ytApiInjected){
    var iv=setInterval(function(){if(window.YT&&window.YT.Player){clearInterval(iv);cb()}},100);
    setTimeout(function(){clearInterval(iv)},6000);
    return;
  }
  _ytApiInjected=true;
  window.onYouTubeIframeAPIReady=function(){if(window.YT&&window.YT.Player)cb()};
  var s=document.createElement('script');
  s.src='https://www.youtube.com/iframe_api';
  document.head.appendChild(s);
}
function autoPlayYoutube(el,id,href,fallbackHtml){
  var posterDiv='<div id="promo-yt-poster" style="position:absolute;inset:0;z-index:2;background:#000">'+ytThumbCard(href)+'</div>';
  var playerDiv='<div id="promo-yt-player" style="position:absolute;inset:0;z-index:1;opacity:0;pointer-events:none"></div>';
  el.innerHTML=posterDiv+playerDiv;
  var playerEl=document.getElementById('promo-yt-player');
  var posterEl=document.getElementById('promo-yt-poster');
  var fired=false;
  function fb(){if(fired)return;fired=true;el.innerHTML=fallbackHtml}
  function showVideo(){
    if(fired)return;
    if(playerEl){playerEl.style.opacity='1';playerEl.style.pointerEvents='auto'}
    if(posterEl){posterEl.style.visibility='hidden';posterEl.style.pointerEvents='none'}
  }
  var stale=setTimeout(fb,10000);
  ensureYouTubeApi(function(){
    if(fired)return;
    try{
      var p=new YT.Player(playerEl,{
        videoId:id,
        width:'100%',
        height:'100%',
        playerVars:{autoplay:1,mute:1,playsinline:1,rel:0},
        events:{
          onReady:function(e){
            var tries=0;
            var iv=setInterval(function(){
              tries++;
              try{
                var st=p.getPlayerState();
                if(st===1){clearInterval(iv);clearTimeout(stale);showVideo()}
                else if(tries>25){clearInterval(iv);fb()}
              }catch(x){clearInterval(iv);fb()}
            },400);
            try{e.target.playVideo()}catch(x){}
          },
          onError:function(){clearTimeout(stale);fb()}
        }
      });
    }catch(e){clearTimeout(stale);fb()}
  });
}
function fbVideoUrl(v,w){
  var u=String(v||'').replace(/^https?:\/\//,'');
  if(!u||!/^(www\.|m\.|web\.|business\.)?(facebook\.com|fb\.watch)\//.test(u))return null;
  var full=(String(v).indexOf('http')===0)?String(v):'https://'+u;
  var q='https://www.facebook.com/plugins/video.php?href='+encodeURIComponent(full)+'&autoplay=1&mute=1&loop=1&show_text=false&allowfullscreen=true&allowTransparency=true';
  if(w)q+='&width='+Math.round(w);
  return q;
}
function autoPlayFacebook(el,url){
  if(!el||!url)return;
  el.style.background='#000';
  if(el._ro)el._ro.disconnect();
  function draw(){
    var w=el.clientWidth||el.offsetWidth||560;
    if(w<80)w=560;
    if(el._w&&Math.abs(el._w-w)<40)return;
    el._w=w;
    var h=Math.round(w/1.78)+70;
    var maxH=Math.round(window.innerHeight*0.78);
    if(h>maxH)h=maxH;
    el.innerHTML='<div style="width:100%;background:#000;text-align:center"><iframe src="'+fbVideoUrl(url,w)+'" title="V\u00eddeo do Facebook" style="width:100%;height:'+h+'px;border:none;overflow:hidden;background:#000" scrolling="no" frameborder="0" allowtransparency="true" allowfullscreen="true" allow="autoplay; fullscreen; picture-in-picture; encrypted-media"></iframe></div>';
    var ifr=el.querySelector('iframe');
    if(ifr&&!ifr._l){
      ifr._l=true;
      var ok=false;
      var to=setTimeout(function(){
        if(!ok)el.innerHTML='<div style="aspect-ratio:16/10;width:100%">'+fbThumbCard(url)+'</div>';
      },12000);
      ifr.addEventListener('load',function(){ok=true;clearTimeout(to)});
    }
  }
  draw();
  if(window.ResizeObserver&&!el._ro){
    el._ro=new ResizeObserver(draw);
    el._ro.observe(el);
  }
}
function mediaEl(p){
  var cls='w-full h-full object-cover';
  var poster=(p&&p.image&&String(p.image).indexOf('idb:')!==0&&String(p.image).indexOf('data:')!==0)?p.image:'';
  if(p&&p.video){
    var vr=String(p.video);
    if(ytEmbedId(vr))return'<div class="aspect-video rounded-xl overflow-hidden bg-black">'+ytThumbCard(vr)+'</div>';
    if(fbVideoUrl(vr))return'<div class="aspect-video rounded-xl overflow-hidden">'+fbThumbCard(vr)+'</div>';
    if(vr.indexOf('idb:')===0)return'<div class="aspect-video rounded-xl overflow-hidden bg-black"><video data-idb="'+vr+'" controls muted class="'+cls+'" poster="'+poster+'"></video></div>';
    return'<div class="aspect-video rounded-xl overflow-hidden bg-black"><video src="'+vr+'" controls muted class="'+cls+'" poster="'+poster+'"></video></div>';
  }
  if(p&&p.image){
    var ir=String(p.image);
    if(ir.indexOf('idb:')===0)return'<div class="rounded-xl overflow-hidden bg-gray-100 h-40"><img data-idb="'+ir+'" class="'+cls+'" alt=""></div>';
    return'<div class="rounded-xl overflow-hidden bg-gray-100 h-40"><img src="'+ir+'" class="'+cls+'" alt=""></div>';
  }
  return'<div class="rounded-xl bg-gray-100 h-40 flex items-center justify-center text-gray-300"><i class="fas fa-image text-4xl"></i></div>';
}

function renderAdminPromos(){
  var promos=DB.promos();
  function med(p){return mediaEl(p)}
  return'<div class="p-4 md:p-8 fade-in">'+
    '<div class="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">'+
      '<div><h1 class="text-xl md:text-2xl font-bold text-gray-900">Promo\u00e7\u00f5es Pop-up</h1><p class="text-gray-400 text-sm">Crie promo\u00e7\u00f5es com imagem ou v\u00eddeo para aparecer ao abrir a loja. Arquivos enviados s\u00e3o salvos na pasta <span class="font-medium text-gray-500">img/promocoes</span></p></div>'+
    '</div>'+
    (State.editingPromo&&DB.promos().find(function(p){return p.id===State.editingPromo})?'<input type="hidden" id="promo-hidden-id" value="'+State.editingPromo+'">':'')+
    '<div class="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100 mb-8">'+
      '<div class="flex items-center justify-between mb-5">'+
        '<h3 class="font-bold text-gray-800">'+(State.editingPromo?'Editar Promo\u00e7\u00e3o':'Nova Promo\u00e7\u00e3o')+'</h3>'+
        '<div class="flex items-center gap-3">'+
          '<span class="text-sm text-gray-500">Ativo ao abrir</span>'+
          '<input id="promo-active" type="checkbox" class="w-5 h-5 rounded accent-green-500 cursor-pointer" '+(State.editingPromo?'':'checked')+'>'+
        '</div>'+
      '</div>'+
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">'+
        '<div><label class="text-sm text-gray-600 mb-1 block">T\u00edtulo da Promo\u00e7\u00e3o *</label>'+
          '<input id="promo-title" type="text" placeholder="Ex: Promo\u00e7\u00e3o de Inverno" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 outline-none"></div>'+
        '<div><label class="text-sm text-gray-600 mb-1 block">Mensagem</label>'+
          '<textarea id="promo-text" rows="2" placeholder="Texto de apoio..." class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 outline-none resize-none"></textarea></div>'+
        '<div><label class="text-sm text-gray-600 mb-1 block">V\u00eddeo (YouTube, URL ou upload)</label>'+
          '<input id="promo-video" type="text" placeholder="YouTube, Facebook (https://www.facebook.com/watch/?v=...) ou https://.../video.mp4" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 outline-none mb-2">'+
          '<input type="file" id="promo-video-file" accept="video/*" class="hidden" onchange="handlePromoVideoFile(this)">'+
          '<button type="button" onclick="document.getElementById(\'promo-video-file\').click()" class="w-full text-sm bg-green-50 hover:bg-green-100 text-green-700 font-medium py-2.5 rounded-xl border border-green-200 transition-colors"><i class="fas fa-cloud-upload-alt mr-1.5"></i>Enviar video do dispositivo</button></div>'+
        '<div><label class="text-sm text-gray-600 mb-1 block">Imagem (URL ou upload)</label>'+
          '<input id="promo-image-url" type="text" placeholder="https://.../imagem.jpg" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 outline-none mb-2">'+
          '<input type="file" id="promo-image-file" accept="image/*" class="hidden" onchange="handlePromoImageFile(this)">'+
          '<button type="button" onclick="document.getElementById(\'promo-image-file\').click()" class="w-full text-sm bg-green-50 hover:bg-green-100 text-green-700 font-medium py-2.5 rounded-xl border border-green-200 transition-colors"><i class="fas fa-cloud-upload-alt mr-1.5"></i>Enviar imagem do dispositivo</button></div>'+
      '</div>'+
      '<div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 mt-5">'+
        '<button onclick="savePromo()" class="bg-green-600 hover:bg-green-500 text-white font-bold px-6 py-3 rounded-xl transition-colors flex items-center justify-center gap-2"><i class="fas fa-save"></i>'+(State.editingPromo?'Salvar Alteracoes':'Cadastrar Promo\u00e7\u00e3o')+'</button>'+
        (State.editingPromo?'<button onclick="cancelEditPromo()" class="px-6 py-3 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-600 font-medium transition-colors">Cancelar</button>':'')+
      '</div>'+
    '</div>'+
    '<div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">'+
      '<div class="flex items-center justify-between px-4 md:px-6 py-4 border-b border-gray-100">'+
        '<h3 class="font-bold text-gray-800">Hist\u00f3rico de Promo\u00e7\u00f5es</h3>'+
        '<span class="text-xs text-gray-400">'+promos.length+' registr'+((promos.length===1)?'o':'os')+'</span>'+
      '</div>'+
      (promos.length==0?'<div class="p-10 text-center text-gray-400"><div class="text-5xl mb-3"><i class="fas fa-bullhorn"></i></div><p>Nenhuma promo\u00e7\u00e3o cadastrada ainda.</p></div>':'<div class="divide-y divide-gray-50">'+
        promos.map(function(p){
          var badgeAv=p.active? '<span class="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium"><i class="fas fa-circle text-[8px] mr-1"></i>Ativa</span>':'<span class="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded-full font-medium"><i class="fas fa-circle text-[8px] mr-1"></i>Inativa</span>';
          return'<div class="p-4 md:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5 hover:bg-green-50/30 transition-colors">'+
            '<div class="w-full sm:w-24 flex-shrink-0">'+med(p)+'</div>'+
            '<div class="flex-1 min-w-0">'+
              '<div class="flex items-center gap-3 mb-1"><span class="font-bold text-gray-900 truncate">'+(p.title||'Sem titulo')+'</span>'+badgeAv+'</div>'+
              '<p class="text-sm text-gray-500 truncate">'+(p.text||'Sem mensagem')+'</p>'+
              '<div class="flex flex-wrap gap-2 mt-2 text-xs text-gray-400">'+
                '<span class="bg-gray-50 px-2 py-0.5 rounded-md"><i class="fas fa-calendar mr-1"></i>'+formatDate(p.createdAt)+'</span>'+
                (p.video?'<span class="bg-gray-50 px-2 py-0.5 rounded-md"><i class="fas fa-video mr-1"></i>V\u00eddeo</span>':'')+
                (p.image?'<span class="bg-gray-50 px-2 py-0.5 rounded-md"><i class="fas fa-image mr-1"></i>Imagem</span>':'')+
              '</div>'+
            '</div>'+
            '<div class="flex items-center gap-2 flex-shrink-0 w-full sm:w-auto">'+
              (p.active
                ?'<button onclick="togglePromoActive(\''+p.id+'\')" class="px-3 py-2 text-sm rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 font-medium transition-colors" title="Desativar"><i class="fas fa-pause mr-1"></i>Desativar</button>'
                :'<button onclick="togglePromoActive(\''+p.id+'\')" class="px-3 py-2 text-sm rounded-lg bg-green-600 hover:bg-green-500 text-white font-medium transition-colors" title="Ativar"><i class="fas fa-play mr-1"></i>Ativar</button>')+
              '<button onclick="editPromo(\''+p.id+'\')" class="px-3 py-2 text-sm rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors" title="Editar"><i class="fas fa-pen mr-1"></i>Editar</button>'+
              '<button onclick="deletePromo(\''+p.id+'\')" class="w-9 h-9 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Excluir"><i class="fas fa-trash text-sm"></i></button>'+
            '</div>'+
          '</div>';
        }).join('')+
      '</div>')+
    '</div>'+
  '</div>';
}

function initPromoForm(){
  var editingId=State.editingPromo;
  var p=editingId?DB.promos().find(function(x){return x.id===editingId}):null;
  _promoImage=null;
  _promoVideo=null;
  if(p){_promoImage=p.image||null;_promoVideo=p.video||null;}
  var t=document.getElementById('promo-title');
  var tx=document.getElementById('promo-text');
  var vid=document.getElementById('promo-video');
  var imgurl=document.getElementById('promo-image-url');
  var active=document.getElementById('promo-active');
  if(t)t.value=p?(p.title||''):'';
  if(tx)tx.value=p?(p.text||''):'';
  if(vid)vid.value=(p&&p.video&&p.video.indexOf('data:')!==0&&p.video.indexOf('idb:')!==0)?(p.video||''):'';
  if(imgurl)imgurl.value=(p&&p.image&&p.image.indexOf('data:')!==0&&p.image.indexOf('idb:')!==0)?(p.image||''):'';
  if(active)active.checked=p?!!p.active:true;
}

async function savePromoMediaToFolder(file){
  if(!window.showDirectoryPicker) return null;
  try{
    var dir=_promoDirHandle;
    if(!dir){
      showToast('Selecione a pasta img/promocoes na janela seguinte','warn');
      dir=await window.showDirectoryPicker({mode:'readwrite'});
      _promoDirHandle=dir;
    }
    var perm=await dir.queryPermission({mode:'readwrite'});
    if(perm!=='granted') perm=await dir.requestPermission({mode:'readwrite'});
    if(perm!=='granted') return null;
    var safeName=Date.now()+'_'+file.name.replace(/[^A-Za-z0-9._-]+/g,'_');
    var handle=await dir.getFileHandle(safeName,{create:true});
    var w=await handle.createWritable();
    await w.write(file);
    await w.close();
    return 'img/promocoes/'+safeName;
  }catch(e){return null}
}

function handlePromoImageFile(input){
  var f=input.files&&input.files[0];
  if(!f) return;
  if(f.type.indexOf('image/')!==0){showToast('Somente arquivos de imagem','warn');input.value='';return}
  _promoImage=null;
  var imgurl=document.getElementById('promo-image-url');
  var saveResult=savePromoMediaToFolder(f);
  compressImage(f,function(src){
    saveResult.then(function(path){
      if(path){
        _promoImage=path;
        if(imgurl){imgurl.value=path;imgurl.placeholder='';}
        showToast('Imagem salva em img/promocoes');
      } else if(_promoImage===null){
        if(src.length>3500000){
          storeMediaBlob(f,f.type||'image/jpeg',function(ref){
            if(ref){
              _promoImage=ref;
              if(imgurl){imgurl.value='';imgurl.placeholder='Imagem carregada do dispositivo.'}
              showToast('Imagem carregada');
            } else {
              _promoImage=src;
              if(imgurl){imgurl.value='';imgurl.placeholder='Imagem carregada do dispositivo.'}
              showToast('Imagem carregada');
            }
          });
        } else {
          _promoImage=src;
          if(imgurl){imgurl.value='';imgurl.placeholder='Imagem carregada do dispositivo.'}
          showToast('Imagem carregada');
        }
      }
    });
  });
  input.value='';
}

function handlePromoVideoFile(input){
  var f=input.files&&input.files[0];
  if(!f) return;
  if(f.type.indexOf('video/')!==0){showToast('Somente arquivos de video','warn');input.value='';return}
  _promoVideo=null;
  var vid=document.getElementById('promo-video');
  showToast('Enviando video, aguarde...');
  savePromoMediaToFolder(f).then(function(path){
    if(path){
      _promoVideo=path;
      if(vid){vid.value=path;vid.placeholder='';}
      showToast('Video salvo em img/promocoes');
    } else {
      storeMediaBlob(f,f.type||'video/mp4',function(ref){
        if(ref){
          _promoVideo=ref;
          if(vid){vid.value='';vid.placeholder='Video carregado do dispositivo.'}
          showToast('Video carregado');
        } else {
          showToast('Falha ao carregar o video','error');
        }
      });
    }
  });
  input.value='';
}

var _savingPromo=false;
async function savePromo(){
  if(_savingPromo) return;
  var title=document.getElementById('promo-title').value.trim();
  if(!title){showToast('Informe o t\u00edtulo da promo\u00e7\u00e3o','warn');return}
  var text=document.getElementById('promo-text').value.trim();
  var video=_promoVideo||document.getElementById('promo-video').value.trim()||null;
  var imageurl=document.getElementById('promo-image-url').value.trim();
  var image=_promoImage||imageurl||null;
  var active=document.getElementById('promo-active').checked;
  if(!image&&!video){showToast('Adicione uma imagem ou v\u00eddeo','warn');return}
  _savingPromo=true;
  try{
    // Imagem em base64 dentro do documento "promos" engordava o doc baixado em
    // TODA visita (chegou a ~380 KB). Sobe ao Storage e guarda so a URL.
    var imgStr=String(image||'');
    if(imgStr.indexOf('data:')===0||imgStr.indexOf('idb:')===0){
      showToast('Enviando imagem, aguarde...','info');
      var upUrl=await uploadProductImage(imgStr,'promocoes',null,'img/promocoes');
      if(upUrl&&String(upUrl).indexOf('http')===0){
        if(imgStr.indexOf('idb:')===0) deleteMediaBlob(imgStr);
        image=upUrl;
      }
    }
    var promos=DB.promos();
    var editingId=State.editingPromo;
    if(editingId){
      var idx=promos.findIndex(function(x){return x.id===editingId});
      if(idx>=0){
        var old=promos[idx];
        if(old.image!==(image||null)&&String(old.image||'').indexOf('idb:')===0)deleteMediaBlob(old.image);
        if(old.video!==(video||null)&&String(old.video||'').indexOf('idb:')===0)deleteMediaBlob(old.video);
        promos[idx]=Object.assign({},promos[idx],{title:title,text:text,video:video||null,image:image,active:active});
        // desativa as demais
        promos.forEach(function(x){if(x.id!==editingId)x.active=false});
      }
    } else {
      // ao criar nova ativa, desativa as demais
      if(active) promos.forEach(function(x){x.active=false});
      promos.unshift({id:'prm'+genId(),title:title,text:text,video:video||null,image:image,active:active,createdAt:new Date().toISOString()});
    }
    var saved=DB.setPromos(promos);
    if(!saved) return;
    showToast(editingId?'Promo\u00e7\u00e3o atualizada com sucesso!':'Promo\u00e7\u00e3o cadastrada com sucesso!');
    State.editingPromo=null;
    _promoImage=null;
    _promoVideo=null;
    renderAdminSection();
    if(active) setTimeout(function(){showPromoPopup(true)},200);
  }finally{
    _savingPromo=false;
  }
}

// Migracao unica das promocoes antigas: sobe para o Storage as imagens que
// ainda estao em base64 (ou presas no IndexedDB local) e regrava o documento
// com URLs leves. Roda somente no painel admin, uma vez por sessao.
var _promoMediaMigrationTried=false;
var _promoMediaMigrationRunning=false;
async function _maybeMigratePromoMedia(){
  if(_promoMediaMigrationTried||_promoMediaMigrationRunning) return false;
  var u=null;
  try{ u=DB.currentUser(); }catch(e){}
  if(!u||u.role!=='admin') return false;
  // Nunca rodar com o cache local de promocoes: espera a leitura do Firestore.
  if(!DB.mem||!DB.mem['_promosFresh']) return false;
  var promos=DB.promos();
  if(!Array.isArray(promos)||!promos.length) return false; // ainda carregando
  _promoMediaMigrationTried=true;
  var todo=promos.filter(function(p){
    var im=p&&p.image?String(p.image):'';
    return im.indexOf('data:')===0||im.indexOf('idb:')===0;
  });
  if(!todo.length) return false;
  _promoMediaMigrationRunning=true;
  var changed=false;
  try{
    for(var i=0;i<todo.length;i++){
      var before=String(todo[i].image||'');
      var url=await uploadProductImage(before,'promocoes',null,'img/promocoes');
      if(url&&String(url).indexOf('http')===0&&url!==before){
        todo[i].image=url;
        if(before.indexOf('idb:')===0) deleteMediaBlob(before);
        changed=true;
      }
    }
    if(changed){
      DB.setPromos(promos);
      saveCache();
      console.info('Agrovel: imagens das promo\u00e7\u00f5es migradas para o Storage.');
    }
  }catch(e){
    console.error('Agrovel migrar midia promocoes',e);
  }finally{
    _promoMediaMigrationRunning=false;
  }
  return changed;
}

function editPromo(id){
  State.editingPromo=id;
  renderAdminSection();
}

function togglePromoActive(id){
  var promos=DB.promos();
  var idx=promos.findIndex(function(x){return x.id===id});
  if(idx<0) return;
  var next=!promos[idx].active;
  if(next) promos.forEach(function(x){x.active=false});
  promos[idx].active=next;
  if(DB.setPromos(promos)){
    showToast(next?'Promo\u00e7\u00e3o ativada!':'Promo\u00e7\u00e3o desativada',next?'success':'warn');
  }
  renderAdminSection();
}

function cancelEditPromo(){
  State.editingPromo=null;
  _promoImage=null;
  _promoVideo=null;
  renderAdminSection();
}

function deletePromo(id){
  if(!confirm('Tem certeza que deseja excluir esta promo\u00e7\u00e3o?')) return;
  var target=DB.promos().find(function(x){return x.id===id});
  if(target){
    deleteMediaBlob(target.image);
    deleteMediaBlob(target.video);
  }
  var promos=DB.promos().filter(function(x){return x.id!==id});
  DB.setPromos(promos);
  if(State.editingPromo===id){State.editingPromo=null;_promoImage=null;_promoVideo=null;}
  showToast('Promo\u00e7\u00e3o exclu\u00edda','warn');
  renderAdminSection();
}

// ============================================================
// ADMIN: DESTAQUES (carrossel da home)
// Produtos em destaque (max. 7) + campanhas fora do catalogo
// ============================================================
function toggleSwitchHtml(on,onclick){
  return '<button type="button" onclick="'+onclick+'" title="'+(on?'Clique para desligar':'Clique para ligar')+'"'+
    ' style="width:44px;height:24px;border-radius:999px;background:'+(on?'#16a34a':'#d1d5db')+';border:none;position:relative;cursor:pointer;flex-shrink:0;transition:background .15s;box-shadow:inset 0 1px 2px rgba(0,0,0,.14)">'+
    '<span style="position:absolute;top:4px;left:'+(on?'24px':'4px')+';width:16px;height:16px;border-radius:999px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:left .15s"></span>'+
  '</button>';
}

function toggleHighlightProduct(id){
  var products=DB.products();
  var p=products.find(function(x){return x.id===id});
  if(!p){
    // O catalogo chega em lotes: o produto pode existir apenas no buffer proprio
    // de destaques. Entra na lista local para o clique ser salvo normalmente.
    var buf=DB.featuredProducts().find(function(x){return x.id===id});
    if(!buf) return;
    p=Object.assign({},buf);
    products=products.concat([p]);
  }
  var on=!p.featured;
  if(on){
    var cnt=featuredProductCount(id);
    if(cnt>=7){showToast('Limite de 7 produtos em destaque atingido. Desligue um para ligar outro.','error');return}
  }
  p.featured=on;
  DB.setProducts(products);
  var onCount=featuredProductCount(null);
  showToast(on?('Produto marcado como destaque ('+onCount+'/7).'):'Produto removido dos destaques','info');
  renderAdminSection();
}

function filterHighlightProducts(val){
  var q=((val||'').toLowerCase()||'').trim();
  var rows=document.querySelectorAll('#hl-products-list > *');
  rows.forEach(function(row){
    var name=(row.getAttribute('data-name')||'');
    row.style.display=q&&name.indexOf(q)<0?'none':'';
  });
}

function renderAdminHighlights(){
  var products=DB.products().slice().sort(function(a,b){
    var af=a&&a.featured?1:0,bf=b&&b.featured?1:0;
    if(af!==bf)return bf-af;
    return (a.name||'').localeCompare(b.name||'');
  });
  var onCount=featuredProductCount(null);
  var overLimit=onCount>5;
  var fills=onCount>5?0:5-onCount;
  var highlights=DB.highlights();
  var bars='';
  var totalBars=Math.max(5,onCount);
  for(var i=0;i<totalBars;i++){
    var col=i<onCount?(i<5?'#16a34a':'#ef4444'):'#e5e7eb';
    bars+='<div style="width:28px;height:8px;border-radius:999px;background:'+col+'"></div>';
  }
  return '<div class="p-4 md:p-8 fade-in">'+
    '<div class="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">'+
      '<div><h1 class="text-xl md:text-2xl font-bold text-gray-900"><i class="fas fa-star text-amber-500 mr-2"></i>Destaques</h1>'+
      '<p class="text-gray-400 text-sm">Controle os produtos em destaque e crie campanhas que aparecem no carrossel da home (m\u00e1ximo de 7 produtos ligados).</p></div>'+
    '</div>'+
    '<div class="bg-white rounded-2xl p-4 md:p-5 shadow-sm border border-gray-100 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">'+
      '<div class="flex items-center gap-3">'+
        '<div class="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center"><i class="fas fa-toggle-on text-lg"></i></div>'+
        '<div><div class="text-sm font-bold '+(overLimit?'text-red-600':'text-gray-800')+'">'+onCount+' de 7 produtos em destaque'+(overLimit?' (excedido)':'')+'</div>'+
        (overLimit
          ?'<div class="text-xs text-red-500">Excede o limite de 7. Desligue '+(onCount-7)+' produto'+(onCount-7===1?'':'s')+' para voltar ao limite.</div>'
          :'<div class="text-xs text-gray-400">'+fills+' vaga'+(fills===1?'':'s')+' restante'+(fills===1?'':'s')+'</div>')+'</div>'+
      '</div>'+
      '<div class="flex gap-1.5">'+bars+'</div>'+
    '</div>'+
    '<div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-8">'+
      '<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 md:px-6 py-4 border-b border-gray-100">'+
        '<div><h3 class="font-bold text-gray-800"><i class="fas fa-box-open text-green-600 mr-2"></i>Produtos</h3>'+
        '<p class="text-xs text-gray-400 mt-0.5">Use o bot\u00e3o liga/desliga ao lado de cada produto para definir os destaques.</p></div>'+
        '<input id="hl-prod-search" type="text" placeholder="Buscar produto..." oninput="filterHighlightProducts(this.value)" style="width:100%;max-width:20rem" class="px-4 py-2 border border-gray-200 rounded-xl focus:border-green-500 outline-none text-sm">'+
      '</div>'+
      '<div id="hl-products-list" class="divide-y divide-gray-50">'+
        (products.length===0?'<div class="p-10 text-center text-gray-400"><div class="text-5xl mb-3"><i class="fas fa-box-open"></i></div><p>Nenhum produto cadastrado.</p></div>':
        products.map(function(p){
          return '<div class="p-4 md:p-5 flex items-center gap-4 hover:bg-green-50/30 transition-colors" data-name="'+(p.name||'').toLowerCase()+'">'+
            '<div class="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">'+thumbImg(productCardImgSrc(p),p,0,p.name)+'</div>'+
            '<div class="flex-1 min-w-0">'+
              '<div class="flex items-center gap-2 flex-wrap"><span class="font-medium text-gray-900 text-sm truncate">'+p.name+'</span>'+
                (p.featured?'<span class="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-bold flex-shrink-0"><i class="fas fa-star mr-0.5"></i>Destaque</span>':'')+
              '</div>'+
              '<div class="text-xs text-gray-400 mt-0.5">'+p.category+' \u2022 SKU: '+p.sku+'</div>'+
            '</div>'+
            toggleSwitchHtml(!!p.featured,"toggleHighlightProduct('"+p.id+"')")+
          '</div>';
        }).join(''))+
      '</div>'+
    '</div>'+
    '<div class="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100 mb-8">'+
      '<div class="flex items-center justify-between mb-5">'+
        '<h3 class="font-bold text-gray-800">'+(State.editingHighlight?'Editar Campanha':'Nova Campanha (destaque fora do cat\u00e1logo)')+'</h3>'+
        (State.editingHighlight?'<button onclick="cancelEditHighlight()" class="text-xs text-gray-500 hover:text-gray-800 border border-gray-200 px-3 py-1.5 rounded-lg transition-colors">Cancelar edi\u00e7\u00e3o</button>':'')+
      '</div>'+
      '<p class="text-sm text-gray-500 mb-4">Campanhas s\u00e3o exibidas apenas no carrossel de destaques da home, com imagem e texto pr\u00f3prios. N\u00e3o contam para o limite de 7 produtos.</p>'+
      '<div class="flex items-center gap-3 mb-4">'+
        '<span class="text-sm text-gray-600">Ativa</span>'+
        '<input id="hl-active" type="checkbox" class="w-5 h-5 rounded accent-green-500 cursor-pointer">'+
      '</div>'+
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">'+
        '<div><label class="text-sm text-gray-600 mb-1 block">T\u00edtulo *</label>'+
          '<input id="hl-title" type="text" placeholder="Ex: Semana do Cliente Agrovel" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 outline-none"></div>'+
        '<div><label class="text-sm text-gray-600 mb-1 block">Texto / Descri\u00e7\u00e3o</label>'+
          '<textarea id="hl-text" rows="2" placeholder="Texto de apoio..." class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 outline-none resize-none"></textarea></div>'+
        '<div class="md:col-span-2"><label class="text-sm text-gray-600 mb-1 block">Imagem (URL ou upload)</label>'+
          '<input id="hl-image-url" type="text" placeholder="https://.../imagem.jpg" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 outline-none mb-2">'+
          '<input type="file" id="hl-image-file" accept="image/*" class="hidden" onchange="handleHighlightImageFile(this)">'+
          '<button type="button" onclick="document.getElementById(\'hl-image-file\').click()" class="text-sm bg-green-50 hover:bg-green-100 text-green-700 font-medium py-2.5 rounded-xl border border-green-200 transition-colors w-full"><i class="fas fa-cloud-upload-alt mr-1.5"></i>Enviar imagem do dispositivo</button></div>'+
      '</div>'+
      '<div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 mt-5">'+
        '<button onclick="saveHighlight()" class="bg-green-600 hover:bg-green-500 text-white font-bold px-6 py-3 rounded-xl transition-colors flex items-center justify-center gap-2"><i class="fas fa-save"></i>'+(State.editingHighlight?'Salvar Alteracoes':'Cadastrar Campanha')+'</button>'+
      '</div>'+
    '</div>'+
    '<div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">'+
      '<div class="flex items-center justify-between px-4 md:px-6 py-4 border-b border-gray-100">'+
        '<h3 class="font-bold text-gray-800"><i class="fas fa-bullhorn text-green-600 mr-2"></i>Campanhas Cadastradas</h3>'+
        '<span class="text-xs text-gray-400">'+highlights.length+' campanha'+(highlights.length===1?'':'s')+'</span>'+
      '</div>'+
      (highlights.length===0?'<div class="p-10 text-center text-gray-400"><div class="text-5xl mb-3"><i class="fas fa-star"></i></div><p>Nenhuma campanha cadastrada ainda.</p></div>':'<div class="divide-y divide-gray-50">'+
        highlights.map(function(h){
          var badge=h.active?'<span class="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium"><i class="fas fa-circle mr-1" style="font-size:8px"></i>Ativa</span>':'<span class="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded-full font-medium"><i class="fas fa-circle mr-1" style="font-size:8px"></i>Inativa</span>';
          return '<div class="p-4 md:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5 hover:bg-green-50/30 transition-colors">'+
            '<div class="w-full sm:w-24 flex-shrink-0">'+mediaEl(h)+'</div>'+
            '<div class="flex-1 min-w-0">'+
              '<div class="flex items-center gap-3 mb-1"><span class="font-bold text-gray-900 truncate">'+(h.title||'Sem titulo')+'</span>'+badge+'</div>'+
              '<p class="text-sm text-gray-500 truncate">'+(h.text||'Sem texto')+'</p>'+
              '<div class="flex flex-wrap gap-2 mt-2 text-xs text-gray-400">'+
                '<span class="bg-gray-50 px-2 py-0.5 rounded-md"><i class="fas fa-calendar mr-1"></i>'+formatDate(h.createdAt)+'</span>'+
                (h.image?'<span class="bg-gray-50 px-2 py-0.5 rounded-md"><i class="fas fa-image mr-1"></i>Imagem</span>':'')+
              '</div>'+
            '</div>'+
            '<div class="flex items-center gap-2 flex-shrink-0 w-full sm:w-auto">'+
              (h.active
                ?'<button onclick="toggleHighlightActive(\''+h.id+'\')" class="px-3 py-2 text-sm rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 font-medium transition-colors" title="Desativar"><i class="fas fa-pause mr-1"></i>Desativar</button>'
                :'<button onclick="toggleHighlightActive(\''+h.id+'\')" class="px-3 py-2 text-sm rounded-lg bg-green-600 hover:bg-green-500 text-white font-medium transition-colors" title="Ativar"><i class="fas fa-play mr-1"></i>Ativar</button>')+
              '<button onclick="editHighlight(\''+h.id+'\')" class="px-3 py-2 text-sm rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors" title="Editar"><i class="fas fa-pen mr-1"></i>Editar</button>'+
              '<button onclick="deleteHighlight(\''+h.id+'\')" class="w-9 h-9 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Excluir"><i class="fas fa-trash text-sm"></i></button>'+
            '</div>'+
          '</div>';
        }).join('')+
      '</div>')+
    '</div>'+
  '</div>';
}

var _highlightImage=null;
var _highlightDirHandle=null;

async function saveHighlightMediaToFolder(file){
  if(!window.showDirectoryPicker) return null;
  try{
    var dir=_highlightDirHandle;
    if(!dir){
      showToast('Selecione a pasta img/destaques na janela seguinte','warn');
      dir=await window.showDirectoryPicker({mode:'readwrite'});
      _highlightDirHandle=dir;
    }
    var perm=await dir.queryPermission({mode:'readwrite'});
    if(perm!=='granted') perm=await dir.requestPermission({mode:'readwrite'});
    if(perm!=='granted') return null;
    var safeName=Date.now()+'_'+file.name.replace(/[^A-Za-z0-9._-]+/g,'_');
    var handle=await dir.getFileHandle(safeName,{create:true});
    var w=await handle.createWritable();
    await w.write(file);
    await w.close();
    return 'img/destaques/'+safeName;
  }catch(e){return null}
}

function handleHighlightImageFile(input){
  var f=input.files&&input.files[0];
  if(!f) return;
  if(f.type.indexOf('image/')!==0){showToast('Somente arquivos de imagem','warn');input.value='';return}
  _highlightImage=null;
  var imgurl=document.getElementById('hl-image-url');
  var saveResult=saveHighlightMediaToFolder(f);
  compressImage(f,function(src,name){
    saveResult.then(function(path){
      if(path){
        _highlightImage=path;
        if(imgurl){imgurl.value=path;imgurl.placeholder='';}
        showToast('Imagem salva em img/destaques');
      } else if(_highlightImage===null){
        if(src.length>3500000){
          storeMediaBlob(f,f.type||'image/jpeg',function(ref){
            if(ref){
              _highlightImage=ref;
              if(imgurl){imgurl.value='';imgurl.placeholder='Imagem carregada do dispositivo.'}
              showToast('Imagem carregada');
            } else {
              _highlightImage=src;
              if(imgurl){imgurl.value='';imgurl.placeholder='Imagem carregada do dispositivo.'}
              showToast('Imagem carregada');
            }
          });
        } else {
          _highlightImage=src;
          if(imgurl){imgurl.value='';imgurl.placeholder='Imagem carregada do dispositivo.'}
          showToast('Imagem carregada');
        }
      }
    });
  });
  input.value='';
}

function initHighlightForm(){
  var editingId=State.editingHighlight;
  var h=editingId?DB.highlights().find(function(x){return x.id===editingId}):null;
  _highlightImage=null;
  if(h){_highlightImage=h.image||null;}
  var t=document.getElementById('hl-title');
  var tx=document.getElementById('hl-text');
  var imgurl=document.getElementById('hl-image-url');
  var active=document.getElementById('hl-active');
  if(t)t.value=h?(h.title||''):'';
  if(tx)tx.value=h?(h.text||''):'';
  if(imgurl)imgurl.value=(h&&h.image&&String(h.image).indexOf('data:')!==0&&String(h.image).indexOf('idb:')!==0)?(h.image||''):'';
  if(active)active.checked=h?!!h.active:true;
}

function saveHighlight(){
  var title=document.getElementById('hl-title').value.trim();
  if(!title){showToast('Informe o t\u00edtulo da campanha','warn');return}
  var text=document.getElementById('hl-text').value.trim();
  var imageurl=document.getElementById('hl-image-url').value.trim();
  var image=_highlightImage||imageurl||null;
  var active=document.getElementById('hl-active').checked;
  var list=DB.highlights();
  var editingId=State.editingHighlight;
  if(editingId){
    var idx=list.findIndex(function(x){return x.id===editingId});
    if(idx>=0){
      var old=list[idx];
      if(old.image!==(image||null)&&String(old.image||'').indexOf('idb:')===0)deleteMediaBlob(old.image);
      list[idx]=Object.assign({},list[idx],{title:title,text:text,image:image,active:active});
    }
  } else {
    list.unshift({id:'hl'+genId(),title:title,text:text,image:image,active:active,createdAt:new Date().toISOString()});
  }
  var saved=DB.setHighlights(list);
  if(!saved) return;
  showToast(editingId?'Campanha atualizada com sucesso!':'Campanha cadastrada com sucesso!');
  State.editingHighlight=null;
  _highlightImage=null;
  renderAdminSection();
}

function editHighlight(id){
  State.editingHighlight=id;
  renderAdminSection();
}

function cancelEditHighlight(){
  State.editingHighlight=null;
  _highlightImage=null;
  renderAdminSection();
}

function toggleHighlightActive(id){
  var list=DB.highlights();
  var idx=list.findIndex(function(x){return x.id===id});
  if(idx<0) return;
  var next=!list[idx].active;
  list[idx].active=next;
  if(DB.setHighlights(list)){
    showToast(next?'Campanha ativada!':'Campanha desativada',next?'success':'warn');
  }
  renderAdminSection();
}

function deleteHighlight(id){
  if(!confirm('Tem certeza que deseja excluir esta campanha?')) return;
  var target=DB.highlights().find(function(x){return x.id===id});
  if(target){
    deleteMediaBlob(target.image);
  }
  var list=DB.highlights().filter(function(x){return x.id!==id});
  DB.setHighlights(list);
  if(State.editingHighlight===id){State.editingHighlight=null;_highlightImage=null;}
  showToast('Campanha exclu\u00edda','warn');
  renderAdminSection();
}

// Estilos do popup de promoções. Injectados por app.js para valer tambem nas
// paginas estaticas ja geradas (cada uma tem seu proprio <style> antigo).
function injectPromoStyles(){
  if(document.getElementById('promo-styles')) return;
  var st=document.createElement('style');
  st.id='promo-styles';
  st.textContent=`
/* ===== Pop-up de promoções ===== */
body.promo-open{overflow:hidden}
#promo-popup{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:20px;overscroll-behavior:contain;-webkit-tap-highlight-color:transparent}
#promo-popup .promo-backdrop{position:absolute;inset:0;z-index:1;background:radial-gradient(circle at 50% 32%,rgba(5,60,44,.62),rgba(1,12,8,.92) 72%),radial-gradient(circle at 14% 86%,rgba(251,191,36,.14),transparent 45%);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);animation:promoBackdropIn .38s ease both;cursor:pointer}
.promo-card{position:relative;z-index:2;width:100%;max-width:540px;max-height:calc(100vh - 40px);overflow:auto;border-radius:26px;background:linear-gradient(165deg,#052e16,#064e3b 60%,#022c22);box-shadow:0 40px 90px -20px rgba(0,0,0,.75);animation:promoCardIn .55s cubic-bezier(.16,1,.3,1) both;scrollbar-width:thin}
.promo-card--video{max-width:760px}
/* Promoção só com imagem: o card é do tamanho da foto, sem borda nem texto. */
.promo-card--image{width:auto;max-width:100%;background:transparent;border-radius:18px}
.promo-media-wrap{position:relative;overflow:hidden;border-radius:26px 26px 0 0;background:#000}
.promo-media-wrap--full{border-radius:inherit}
.promo-card--image .promo-media-wrap{border-radius:18px;background:transparent}
.promo-media-video{display:block;width:100%;height:auto;max-height:min(70vh,660px);object-fit:contain;background:#000}
.promo-media-img{display:block;width:auto;height:auto;max-width:100%;max-height:min(78vh,780px);margin-inline:auto;background:transparent}
.promo-video-frame{position:relative;width:100%;aspect-ratio:16/9;background:#000;overflow:hidden}
.promo-video-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.promo-fb-frame{position:relative;width:100%;background:#000;overflow:hidden}
.promo-fb-frame iframe{display:block;width:100%;border:0}
.promo-title{display:block;font-size:1.1rem;font-weight:800;line-height:1.25;color:#fff;text-shadow:0 2px 12px rgba(0,0,0,.5)}
.promo-text{margin:6px 0 0;font-size:.86rem;line-height:1.55;color:rgba(209,250,229,.86)}
.promo-close{position:absolute;z-index:5;top:14px;right:14px;width:42px;height:42px;border:1px solid rgba(255,255,255,.28);border-radius:50%;background:rgba(4,20,12,.55);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 8px 24px rgba(0,0,0,.35);transition:background .2s,transform .2s,border-color .2s,color .2s}
.promo-close:hover{background:#fbbf24;border-color:#fbbf24;color:#052e16;transform:rotate(90deg)}
.promo-close:focus-visible{outline:3px solid #fde482;outline-offset:3px}
.promo-close svg{width:18px;height:18px}
.promo-empty{position:relative;overflow:hidden;padding:58px 28px 34px;background:linear-gradient(160deg,#03301f,#065f46 55%,#022c22);color:#fff;text-align:left}
.promo-empty::before{content:'';position:absolute;width:260px;height:260px;top:-120px;right:-90px;border-radius:50%;background:radial-gradient(circle,rgba(253,224,71,.28),transparent 68%);animation:promoGlow 6s ease-in-out infinite}
.promo-empty::after{content:'';position:absolute;width:220px;height:220px;bottom:-120px;left:-70px;border-radius:50%;background:radial-gradient(circle,rgba(94,234,212,.24),transparent 68%);animation:promoGlow 7s ease-in-out infinite reverse}
.promo-empty-content{position:relative;z-index:2}
.promo-empty-content .promo-title{font-size:clamp(1.25rem,4vw,1.7rem)}
.promo-empty-content .promo-text{margin-top:9px;color:rgba(220,252,231,.9)}
.promo-mark{display:inline-flex;align-items:center;justify-content:center;width:46px;height:46px;margin-bottom:16px;border-radius:14px;background:linear-gradient(135deg,#fbbf24,#fde482);color:#052e16;font-size:1.1rem;box-shadow:0 14px 30px -12px rgba(251,191,36,.9)}
@keyframes promoBackdropIn{from{opacity:0}to{opacity:1}}
@keyframes promoCardIn{from{opacity:0;transform:scale(.9) translateY(22px);filter:blur(8px)}60%{opacity:1;filter:blur(0)}to{opacity:1;transform:none;filter:blur(0)}}
@keyframes promoGlow{0%,100%{opacity:.6;transform:scale(.92)}50%{opacity:1;transform:scale(1.08)}}
@media (max-width:640px){
  #promo-popup{padding:10px}
  .promo-card{max-width:100%;max-height:calc(100vh - 20px);border-radius:20px}
  .promo-card--image{border-radius:14px}
  .promo-card--image .promo-media-wrap{border-radius:14px}
  .promo-media-wrap{border-radius:20px 20px 0 0}
  .promo-media-video{max-height:64vh}
  .promo-media-img{max-height:78vh}
  .promo-title{font-size:1rem}
  .promo-text{font-size:.8rem}
  .promo-close{top:10px;right:10px;width:38px;height:38px}
  .promo-close svg{width:16px;height:16px}
  .promo-empty{padding:52px 20px 28px}
}
@media (prefers-reduced-motion:reduce){
  #promo-popup .promo-backdrop,.promo-card,.promo-empty::before,.promo-empty::after{animation:none!important}
}
`;
  document.head.appendChild(st);
}

function promoCloseBtnHtml(){
  return '<button type="button" class="promo-close" onclick="closePromoPopup()" aria-label="Fechar promoção" title="Fechar">'+
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"></path></svg>'+
  '</button>';
}
// Escape fecha o popup mesmo quando o foco esta fora dele. Se o Bombástico
// estiver aberto, o Escape é dele (camada superior).
document.addEventListener('keydown',function(e){
  if(e.key!=='Escape'||!document.getElementById('promo-popup')) return;
  if(document.querySelector('#bombastico-root .bombastico-overlay')) return;
  e.preventDefault();
  closePromoPopup();
});
var _promoAutoShown=false;
function markPromoDataReady(){
  showPromoPopup();
  // Sem popup ativo na tela (nenhuma promocao ou ja consumido): garante que a
  // vitrine seja iniciada imediatamente (fallback; a FASE 3 ja roda em background).
  if(!document.getElementById('promo-popup')) startDeferredProductsLoad();
}
function showPromoPopup(force){
  injectPromoStyles();
  var promos=DB.promos();
  if(!Array.isArray(promos)) return;
  var active=promos.find(function(x){return x.active});
  if(!active) return;
  if(_promoAutoShown&&!force) return;
  _promoAutoShown=true;
  trackEvent('promo_view',{title:active.title});
  var existing=document.getElementById('promo-popup');
  if(existing)existing.remove();
  var pimg=active.image;
  var pvid=active.video;
  var hasMedia=!!(pvid||pimg);
  var mediaHtml='';

  if(pvid){
    var pv=String(pvid);
    var imgPoster=(pimg&&String(pimg).indexOf('idb:')!==0)?String(pimg):'';
    if(ytEmbedId(pv)){
      mediaHtml='<div id="promo-youtube" class="promo-video-frame"></div>';
    } else if(fbVideoUrl(pv)){
      mediaHtml='<div id="promo-facebook" class="promo-fb-frame"></div>';
    } else if(pv.indexOf('idb:')===0){
      mediaHtml='<video data-idb="'+pv+'" class="promo-media-video" autoplay loop muted playsinline controls poster="'+imgPoster+'"></video>';
    } else {
      mediaHtml='<video src="'+pv+'" class="promo-media-video" autoplay loop muted playsinline controls poster="'+imgPoster+'"></video>';
    }
  } else if(pimg){
    var ir=String(pimg);
    if(ir.indexOf('idb:')===0) mediaHtml='<img data-idb="'+ir+'" class="promo-media-img" fetchpriority="high" alt="">';
    else mediaHtml='<img src="'+ir+'" class="promo-media-img" fetchpriority="high" alt="">';
  }

  var cardBody='';
  if(hasMedia){
    // Na promoção com mídia só aparecem a imagem/vídeo e o X de fechar.
    cardBody='<div class="promo-media-wrap promo-media-wrap--full">'+
      promoCloseBtnHtml()+
      mediaHtml+
    '</div>';
  } else {
    cardBody='<div class="promo-empty">'+
      promoCloseBtnHtml()+
      '<div class="promo-empty-content">'+
        '<span class="promo-mark" aria-hidden="true"><i class="fas fa-bullhorn"></i></span>'+
        (active.title?'<strong class="promo-title">'+active.title+'</strong>':'')+
        (active.text?'<p class="promo-text">'+active.text+'</p>':'')+
      '</div>'+
    '</div>';
  }

  var dv=document.createElement('div');
  dv.id='promo-popup';
  dv.className='promo-root';
  dv.setAttribute('role','dialog');
  dv.setAttribute('aria-modal','true');
  if(active.title) dv.setAttribute('aria-label',active.title);
  dv.innerHTML=
    '<div class="promo-backdrop" onclick="closePromoPopup()"></div>'+
    '<div class="promo-card'+(pvid?' promo-card--video':(pimg?' promo-card--image':''))+'">'+
      cardBody+
    '</div>';
  document.body.appendChild(dv);
  document.body.classList.add('promo-open');
  resolveIdbMedia(dv);
  var ytWrap=document.getElementById('promo-youtube');
  if(ytWrap&&pvid&&ytEmbedId(pvid))autoPlayYoutube(ytWrap,ytEmbedId(pvid),pvid,ytThumbCard(pvid));
  var fbWrap=document.getElementById('promo-facebook');
  if(fbWrap&&pvid&&fbVideoUrl(pvid))autoPlayFacebook(fbWrap,pvid);

  var closeBtn=dv.querySelector('.promo-close');
  if(closeBtn){
    setTimeout(function(){
      if(!document.getElementById('promo-popup')) return;
      try { closeBtn.focus({preventScroll:true}); } catch(e) { try { closeBtn.focus(); } catch(e2) {} }
    },60);
  }
}

function closePromoPopup(){
  var dv=document.getElementById('promo-popup');
  if(dv)dv.remove();
  document.body.classList.remove('promo-open');
  // Fim do popup: a vitrine ja carregou em segundo plano; garante o start (fallback).
  startDeferredProductsLoad();
}

// ============================================================
// ADMIN: NOTICIAS (AgrovelInforma)
// ============================================================
var _newsCover=null;
var _newsVideo=null;
var _newsVideoRemoved=false;
var _newsDirHandle=null;
var _newsVideoDirHandle=null;

async function saveNewsMediaToFolder(file){
  if(!window.showDirectoryPicker) return null;
  try{
    var dir=_newsDirHandle;
    if(!dir){
      showToast('Selecione a pasta img/noticias na janela seguinte','warn');
      dir=await window.showDirectoryPicker({mode:'readwrite'});
      _newsDirHandle=dir;
    }
    var perm=await dir.queryPermission({mode:'readwrite'});
    if(perm!=='granted') perm=await dir.requestPermission({mode:'readwrite'});
    if(perm!=='granted') return null;
    var safeName=Date.now()+'_'+file.name.replace(/[^A-Za-z0-9._-]+/g,'_');
    var handle=await dir.getFileHandle(safeName,{create:true});
    var w=await handle.createWritable();
    await w.write(file);
    await w.close();
    return 'img/noticias/'+safeName;
  }catch(e){return null}
}

async function saveNewsVideoToFolder(file){
  if(!window.showDirectoryPicker) return null;
  try{
    var dir=_newsVideoDirHandle;
    if(!dir){
      showToast('Selecione a pasta video na janela seguinte','warn');
      dir=await window.showDirectoryPicker({mode:'readwrite'});
      _newsVideoDirHandle=dir;
    }
    var perm=await dir.queryPermission({mode:'readwrite'});
    if(perm!=='granted') perm=await dir.requestPermission({mode:'readwrite'});
    if(perm!=='granted') return null;
    var safeName=Date.now()+'_'+file.name.replace(/[^A-Za-z0-9._-]+/g,'_');
    var handle=await dir.getFileHandle(safeName,{create:true});
    var w=await handle.createWritable();
    await w.write(file);
    await w.close();
    return 'video/'+safeName;
  }catch(e){return null}
}

function handleNewsCoverFile(input){
  var f=input.files&&input.files[0];
  if(!f) return;
  if(f.type.indexOf('image/')!==0){showToast('Somente arquivos de imagem','warn');input.value='';return}
  _newsCover=null;
  var imgurl=document.getElementById('news-cover-url');
  var saveResult=saveNewsMediaToFolder(f);
  compressImage(f,function(src){
    saveResult.then(function(path){
      if(path){
        _newsCover=path;
        if(imgurl){imgurl.value=path;imgurl.placeholder='';}
        showToast('Imagem salva em img/noticias');
        updateMediaPreview();
      } else if(_newsCover===null){
        if(src.length>3500000){
          storeMediaBlob(f,f.type||'image/jpeg',function(ref){
            if(ref){_newsCover=ref;if(imgurl){imgurl.value='';imgurl.placeholder='Imagem carregada do dispositivo.';}}
            else{_newsCover=src;if(imgurl){imgurl.value='';imgurl.placeholder='Imagem carregada do dispositivo.';}}
            showToast('Imagem carregada');
            updateMediaPreview();
          });
        } else {
          _newsCover=src;
          if(imgurl){imgurl.value='';imgurl.placeholder='Imagem carregada do dispositivo.';}
          showToast('Imagem carregada');
          updateMediaPreview();
        }
      }
    });
  });
  input.value='';
}

function handleNewsVideoFile(input){
  var f=input.files&&input.files[0];
  if(!f) return;
  if(f.type.indexOf('video/')!==0){showToast('Somente arquivos de video','warn');input.value='';return}
  _newsVideo=null;
  _newsVideoRemoved=false;
  var vid=document.getElementById('news-video');
  showToast('Enviando video, aguarde...');
  saveNewsVideoToFolder(f).then(function(path){
    if(path){
      _newsVideo=path;
      if(vid){vid.value=path;vid.placeholder='';}
      showToast('Video salvo em video');
      updateMediaPreview();
    } else {
      storeMediaBlob(f,f.type||'video/mp4',function(ref){
        if(ref){_newsVideo=ref;if(vid){vid.value='';vid.placeholder='Video carregado do dispositivo.';}showToast('Video carregado');updateMediaPreview();}
        else{showToast('Falha ao carregar o video','error');}
      });
    }
  });
  input.value='';
}

function updateMediaPreview(){
  var el=document.getElementById('news-media-preview');
  if(!el) return;
  var cur=DB.news().find(function(x){return x.id===State.editNewsId});
  var cover=_newsCover||document.getElementById('news-cover-url').value.trim()||(cur&&cur.cover)||'';
  var vidInp=document.getElementById('news-video');
  var pending=_newsVideo||(vidInp?vidInp.value.trim():'')||'';
  var video=pending;
  if(!video&&cur&&cur.video&&!_newsVideoRemoved) video=cur.video;
  if(!cover&&!video){el.innerHTML='<span class="text-xs text-gray-400">Sem midia. Adicione uma capa e/ou video.</span>';return;}
  var delBtn='';
  if(video) delBtn='<div class="mt-2"><button type="button" onclick="removeNewsVideo()" class="w-full text-sm bg-red-50 hover:bg-red-100 text-red-600 font-medium py-2 rounded-xl border border-red-200 transition-colors"><i class="fas fa-trash mr-1.5"></i>Remover v\u00eddeo</button></div>';
  el.innerHTML=mediaEl({image:cover,video:video})+delBtn;
  resolveIdbMedia(el);
}

function removeNewsVideo(){
  _newsVideo=null;
  _newsVideoRemoved=true;
  var vid=document.getElementById('news-video');
  if(vid){vid.value='';vid.placeholder='';}
  updateMediaPreview();
  showToast('V\u00eddeo removido. Salve para confirmar.','warn');
}

function newsVideoInput(){
  var inp=document.getElementById('news-video');
  if(inp&&inp.value.trim()) _newsVideoRemoved=false;
  updateMediaPreview();
}

function updateNewsPreview(){
  var ta=document.getElementById('news-content');
  var ed=document.getElementById('news-editor');
  var pv=document.getElementById('news-preview');
  if(!pv) return;
  var html='';
  if(ed&&!_newsHtmlMode&&ed.innerHTML) html=ed.innerHTML;
  else if(ta&&ta.value) html=ta.value;
  pv.innerHTML='<div class="news-body">'+(html?newsToHtml(html):'<span class="text-gray-400">Pr\u00e9-visualiza\u00e7\u00e3o vazia.</span>')+'</div>';
  resolveIdbMedia(pv);
}

function renderAdminNews(){
  var news=DB.news()||[];
  var sorted=news.slice().sort(function(a,b){return new Date(b.createdAt)-new Date(a.createdAt)});
  return '<div class="p-4 md:p-8 fade-in">'+
    '<div class="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">'+
      '<div><h1 class="text-xl md:text-2xl font-bold text-gray-900">Not\u00edcias / Blog</h1><p class="text-gray-400 text-sm">'+news.length+' publica\u00e7\u00f5es no AGROVEL Informa</p></div>'+
      '<button onclick="startNewsForm(null)" class="bg-green-600 hover:bg-green-500 text-white font-bold px-5 py-2.5 rounded-xl transition-colors flex items-center gap-2 text-sm"><i class="fas fa-plus"></i>Nova Not\u00edcia</button>'+
    '</div>'+
    '<div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-x-auto">'+
      '<table class="w-full min-w-[720px]">'+
        '<thead class="bg-gray-50 border-b border-gray-100">'+
          '<tr><th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Publica\u00e7\u00e3o</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Categoria</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Data</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Views</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>'+
          '<th class="px-5 py-4 text-center text-xs font-semibold text-gray-500 uppercase">A\u00e7\u00f5es</th></tr>'+
        '</thead>'+
        '<tbody>'+
          sorted.map(function(n){return '<tr class="border-b border-gray-50 hover:bg-green-50/30 transition-colors">'+
            '<td class="px-5 py-4"><div class="flex items-center gap-3">'+
              '<div class="w-14 h-12 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">'+newsCoverImg(n,'w-full h-full object-cover')+'</div>'+
              '<div><div class="font-medium text-gray-900 text-sm max-w-[280px] truncate">'+esc(n.title)+'</div>'+
              '<div class="text-xs text-gray-400">'+(n.featured?'<span class="text-amber-600 font-medium mr-2"><i class="fas fa-star mr-0.5"></i>Destaque</span>':'')+(n.video?'<span class="text-red-500"><i class="fas fa-video mr-0.5"></i>V\u00eddeo</span>':'')+'</div></div></div></td>'+
            '<td class="px-5 py-4"><span class="text-xs bg-green-100 text-green-700 px-2.5 py-1 rounded-full font-medium">'+esc(n.category||'Not\u00edcias')+'</span></td>'+
            '<td class="px-5 py-4 text-sm text-gray-600">'+newsDate(n.createdAt)+'</td>'+
            '<td class="px-5 py-4 text-sm font-bold text-gray-800">'+(n.views||0)+'</td>'+
            '<td class="px-5 py-4">'+
              '<button onclick="toggleNewsActive(\''+n.id+'\')" class="text-xs px-3 py-1.5 rounded-full font-medium transition-colors '+(n.active?'bg-green-100 text-green-700 hover:bg-green-200':'bg-red-100 text-red-700 hover:bg-red-200')+'">'+(n.active?'Ativa':'Inativa')+'</button>'+
            '</td>'+
            '<td class="px-5 py-4"><div class="flex items-center justify-center gap-2">'+
              '<button onclick="navigate(\'blog-post\',{newsId:\''+n.id+'\'})" title="Visualizar" class="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"><i class="fas fa-eye text-sm"></i></button>'+
              '<button onclick="startNewsForm(\''+n.id+'\')" title="Editar" class="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 transition-colors"><i class="fas fa-edit text-sm"></i></button>'+
              '<button onclick="deleteNews(\''+n.id+'\')" title="Excluir" class="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"><i class="fas fa-trash text-sm"></i></button>'+
            '</div></td>'+
          '</tr>'}).join('')+
        '</tbody>'+
      '</table>'+
      (news.length===0?'<div class="p-10 text-center text-gray-400"><div class="text-5xl mb-3"><i class="fas fa-newspaper"></i></div><p>Nenhuma not\u00edcia cadastrada. Clique em "Nova Not\u00edcia" para come\u00e7ar.</p></div>':'')+
    '</div>'+
  '</div>';
}

function renderNewsForm(id){
  var n=id?DB.news().find(function(x){return x.id===id}):null;
  function v(key){return n?n[key]||'':''}
  function vlist(key){return n&&Array.isArray(n[key])&&n[key].length?n[key].join(', '):''}
  return '<div class="p-4 md:p-8 fade-in max-w-3xl">'+
    '<div class="flex items-center gap-3 mb-6">'+
      '<button onclick="switchAdminSection(\'news\')" class="text-gray-400 hover:text-gray-700 transition-colors"><i class="fas fa-arrow-left text-lg"></i></button>'+
      '<div><h1 class="text-xl md:text-2xl font-bold text-gray-900">'+(n?'Editar':'Nova')+' Not\u00edcia</h1><p class="text-gray-400 text-sm">'+(n?'Publicada em '+newsDate(n.createdAt):'Preencha os dados da publica\u00e7\u00e3o')+'</p></div>'+
    '</div>'+
    '<form onsubmit="saveNews(event,\''+(id||'')+'\')" class="space-y-6">'+
      '<div class="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100">'+
        '<h3 class="font-bold text-gray-800 mb-4">Conte\u00fado</h3>'+
        '<div class="space-y-4">'+
          '<div><label class="text-sm text-gray-600 mb-1 block">T\u00edtulo da Not\u00edcia *</label>'+
            '<input name="title" required value="'+esc(v('title'))+'" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="Ex: Calend\u00e1rio sanit\u00e1rio do gado de corte em 2026"></div>'+
          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">'+
            '<div><label class="text-sm text-gray-600 mb-1 block">Categoria</label>'+
              '<select name="category" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 outline-none bg-white cursor-pointer">'+
                NEWS_CATEGORIES.map(function(c){return '<option '+(v('category')===c?'selected':'')+'>'+c+'</option>'}).join('')+
              '</select></div>'+
            '<div><label class="text-sm text-gray-600 mb-1 block">Tags (separadas por v\u00edrgula)</label>'+
              '<input name="tags" value="'+esc(vlist('tags'))+'" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="bovinos, sanidade, vacina"></div>'+
          '</div>'+
          '<div><label class="text-sm text-gray-600 mb-1 block">Resumo (aparece nos cards do blog)</label>'+
            '<textarea name="excerpt" rows="3" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none resize-none" placeholder="Resumo curto da publica\u00e7\u00e3o...">'+esc(v('excerpt'))+'</textarea></div>'+
          '<div><label class="text-sm text-gray-600 mb-1 block">Conte\u00fado da Not\u00edcia *</label>'+
            '<div class="mb-2 text-xs text-gray-400 bg-green-50 border border-green-100 rounded-xl px-3 py-2 leading-relaxed">Editor visual: use a barra de ferramentas para formatar o texto, inserir links, imagens e v\u00eddeos do YouTube. Conte\u00fados antigos em marca\u00e7\u00e3o (markdown) continuam compat\u00edveis.</div>'+
            '<div class="border border-gray-200 rounded-xl overflow-hidden bg-white">'+
              newsToolbarHTML()+
              '<div id="news-editor" contenteditable="true" class="news-body px-4 py-3 text-sm outline-none" data-placeholder="Escreva aqui o conte\u00fado da not\u00edcia..." oninput="newsEditorSync();updateNewsPreview()" onkeyup="updateNewsToolbar()" onmouseup="updateNewsToolbar()" spellcheck="false"></div>'+
              '<textarea name="content" id="news-content" rows="12" hidden oninput="updateNewsPreview()" class="w-full px-4 py-3 font-mono text-sm resize-y outline-none border-t border-gray-200" placeholder="C\u00f3digo HTML / markdown do conte\u00fado...">'+esc(v('content'))+'</textarea>'+
              '<input type="file" id="news-editor-img" accept="image/*" class="hidden" onchange="handleNewsEditorImage(this)">'+
              '<div class="flex items-center justify-between gap-2 px-3 py-1.5 bg-gray-50 border-t border-gray-100 text-xs text-gray-400">'+
                '<span id="news-editor-status"></span>'+
                '<span id="news-editor-hint">Editor visual</span>'+
              '</div>'+
            '</div></div>'+
          '<div>'+
            '<label class="text-sm text-gray-600 mb-1 block font-medium">Pr\u00e9-visualiza\u00e7\u00e3o</label>'+
            '<div id="news-preview" class="border border-gray-200 rounded-xl p-4 bg-gray-50 text-sm overflow-auto max-h-80"><div class="news-body">'+newsToHtml(v('content'))+'</div></div>'+
          '</div>'+
        '</div>'+
      '</div>'+
      '<div class="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100">'+
        '<h3 class="font-bold text-gray-800 mb-4">M\u00eddia</h3>'+
        '<p class="text-xs text-gray-400 mb-4">A capa \u00e9 a imagem principal do card. O v\u00eddeo pode ser do YouTube, de uma URL (.mp4) ou enviado do dispositivo &mdash; ele aparece dentro da publica\u00e7\u00e3o.</p>'+
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">'+
          '<div><label class="text-sm text-gray-600 mb-1 block">Capa (URL ou upload)</label>'+
            '<input id="news-cover-url" type="text" oninput="updateMediaPreview()" placeholder="https://.../capa.jpg" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 outline-none mb-2">'+
            '<input type="file" id="news-cover-file" accept="image/*" class="hidden" onchange="handleNewsCoverFile(this)">'+
            '<button type="button" onclick="document.getElementById(\'news-cover-file\').click()" class="w-full text-sm bg-green-50 hover:bg-green-100 text-green-700 font-medium py-2.5 rounded-xl border border-green-200 transition-colors"><i class="fas fa-cloud-upload-alt mr-1.5"></i>Enviar capa do dispositivo</button></div>'+
          '<div><label class="text-sm text-gray-600 mb-1 block">V\u00eddeo (YouTube, URL ou upload)</label>'+
            '<input id="news-video" type="text" oninput="newsVideoInput()" placeholder="https://www.youtube.com/watch?v=... ou https://.../video.mp4" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 outline-none mb-2">'+
            '<input type="file" id="news-video-file" accept="video/*" class="hidden" onchange="handleNewsVideoFile(this)">'+
            '<button type="button" onclick="document.getElementById(\'news-video-file\').click()" class="w-full text-sm bg-green-50 hover:bg-green-100 text-green-700 font-medium py-2.5 rounded-xl border border-green-200 transition-colors"><i class="fas fa-cloud-upload-alt mr-1.5"></i>Enviar v\u00eddeo do dispositivo</button></div>'+
        '</div>'+
        '<div class="mt-4 p-3 bg-gray-50 border border-gray-100 rounded-xl" id="news-media-preview"></div>'+
      '</div>'+
      '<div class="flex items-center gap-6 flex-wrap bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100">'+
        '<label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" name="featured" '+(n&&n.featured?'checked':'')+' class="w-4 h-4 rounded accent-green-500"><span class="text-sm text-gray-700">Publica\u00e7\u00e3o em Destaque</span></label>'+
        '<label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" name="active" '+(!n||n.active?'checked':'')+' class="w-4 h-4 rounded accent-green-500"><span class="text-sm text-gray-700">Publica\u00e7\u00e3o Ativa</span></label>'+
      '</div>'+
      '<div class="flex gap-4">'+
        '<button type="submit" class="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-3.5 rounded-xl transition-all hover:shadow-lg"><i class="fas fa-save mr-2"></i>'+(n?'Salvar Altera\u00e7\u00f5es':'Publicar Not\u00edcia')+'</button>'+
        '<button type="button" onclick="switchAdminSection(\'news\')" class="px-6 py-3.5 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-600 font-medium transition-colors">Cancelar</button>'+
      '</div>'+
    '</form>'+
  '</div>';
}

function initNewsForm(id){
  var n=id?DB.news().find(function(x){return x.id===id}):null;
  _newsCover=null;
  _newsVideo=null;
  _newsVideoRemoved=false;
  if(n){if(n.cover)_newsCover=n.cover;if(n.video)_newsVideo=n.video;}
  var cu=document.getElementById('news-cover-url');
  if(cu) cu.value=(n&&n.cover&&String(n.cover).indexOf('data:')!==0&&String(n.cover).indexOf('idb:')!==0)?n.cover:'';
  var nv=document.getElementById('news-video');
  if(nv) nv.value=(n&&n.video&&String(n.video).indexOf('data:')!==0&&String(n.video).indexOf('idb:')!==0)?n.video:'';
  newsEditorSetup(n&&n.content?n.content:'');
  updateMediaPreview();
}

function startNewsForm(id){State.adminSection='news-form';State.editNewsId=id;renderAdminSection();}

function saveNews(e,id){
  e.preventDefault();
  if(!_newsHtmlMode) newsEditorSync();
  var f=new FormData(e.target);
  var title=f.get('title').trim();
  if(!title){showToast('Informe o t\u00edtulo da not\u00edcia','warn');return}
  var cover=_newsCover||document.getElementById('news-cover-url').value.trim()||null;
  var video=_newsVideoRemoved?null:(_newsVideo||document.getElementById('news-video').value.trim()||null);
  var featured=f.get('featured')==='on';
  var active=f.get('active')==='on';
  var data={
    title:title,
    category:f.get('category')||'Not\u00edcias',
    excerpt:f.get('excerpt')||'',
    content:f.get('content')||'',
    tags:(f.get('tags')||'').split(',').map(function(t){return t.trim()}).filter(Boolean),
    cover:cover,
    video:video||null,
    featured:featured,
    active:active
  };
  var news=DB.news();
  if(id){
    var idx=news.findIndex(function(x){return x.id===id});
    if(idx>=0){
      var old=news[idx];
      if(String(old.cover||'').indexOf('idb:')===0&&old.cover!==cover)deleteMediaBlob(old.cover);
      if(String(old.video||'').indexOf('idb:')===0&&old.video!==video)deleteMediaBlob(old.video);
      news[idx]=Object.assign({},news[idx],data);
    }
    showToast('Not\u00edcia atualizada com sucesso!');
  } else {
    news.unshift(Object.assign({id:'n'+genId()},data,{author:BLOG_AUTHOR_NAME,views:0,createdAt:new Date().toISOString()}));
    showToast('Not\u00edcia cadastrada com sucesso!');
  }
  if(DB.setNews(news)) switchAdminSection('news');
}

function toggleNewsActive(id){
  var news=DB.news();
  var n=news.find(function(x){return x.id===id});
  if(n){n.active=!n.active;DB.setNews(news);renderAdminSection();showToast(n.active?'Not\u00edcia ativada!':'Not\u00edcia desativada','info');}
}

function deleteNews(id){
  if(!confirm('Tem certeza que deseja excluir esta not\u00edcia?')) return;
  var target=DB.news().find(function(x){return x.id===id});
  if(target){deleteMediaBlob(target.cover);deleteMediaBlob(target.video);}
  var news=DB.news().filter(function(x){return x.id!==id});
  DB.setNews(news);
  if(State.editNewsId===id){State.editNewsId=null;_newsCover=null;_newsVideo=null;_newsVideoRemoved=false;}
  showToast('Not\u00edcia exclu\u00edda','warn');
  renderAdminSection();
}

// ============================================================
// NEWS RICH EDITOR (Conte\u00fado da Not\u00edcia)
// ============================================================
// ============================================================
// ADMIN: DEPOIMENTOS (moderacao das mensagens enviadas pelo site)
// ============================================================
var _testiFilter='todos';
function setTestiFilter(f){ _testiFilter=f; renderAdminSection(); }
function testimonialStatusBadge(s){
  var c={aprovado:'bg-green-100 text-green-700',pendente:'bg-amber-100 text-amber-700',rejeitado:'bg-red-100 text-red-700'};
  var l={aprovado:'Publicado',pendente:'Aguardando',rejeitado:'Oculto'};
  return '<span class="px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap '+(c[s]||'bg-gray-100 text-gray-600')+'">'+(l[s]||esc(s))+'</span>';
}
function testimonialStatCard(icon,label,value,color){
  return '<div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">'+
    '<div class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 '+color+'"><i class="fas '+icon+'"></i></div>'+
    '<div><div class="text-xl font-extrabold text-gray-900 leading-none">'+value+'</div>'+
    '<div class="text-xs text-gray-500 mt-1">'+label+'</div></div>'+
  '</div>';
}
function renderAdminTestimonials(){
  var list=DB.testimonials()||[];
  var pend=list.filter(function(t){return t.status==='pendente'}).length;
  var aprov=list.filter(function(t){return t.status==='aprovado'}).length;
  var rej=list.filter(function(t){return t.status==='rejeitado'}).length;
  var filtered=list.filter(function(t){return _testiFilter==='todos'||t.status===_testiFilter});
  var order={pendente:0,aprovado:1,rejeitado:2};
  filtered=filtered.slice().sort(function(a,b){
    var oa=order[a.status]===undefined?3:order[a.status];
    var ob=order[b.status]===undefined?3:order[b.status];
    if(oa!==ob) return oa-ob;
    return new Date(b.createdAt)-new Date(a.createdAt);
  });
  var tabs=[['todos','Todos',list.length],['pendente','Aguardando',pend],['aprovado','Publicados',aprov],['rejeitado','Ocultos',rej]];
  var body='';
  if(filtered.length){
    body='<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">'+filtered.map(function(t){
      return '<div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col'+(t.status==='pendente'?' border-l-4 border-l-amber-400':'')+'">'+
        '<div class="flex items-start justify-between gap-3 mb-3">'+
          '<div class="flex items-center gap-3 min-w-0">'+
            '<div class="w-10 h-10 rounded-full bg-gradient-to-br '+testimonialAvatarBg(t.name)+' text-white flex items-center justify-center text-[11px] font-bold flex-shrink-0">'+testimonialInitials(t.name)+'</div>'+
            '<div class="min-w-0">'+
              '<div class="font-bold text-gray-900 text-sm truncate">'+esc(t.name)+'</div>'+
              '<div class="text-xs text-gray-400 truncate">'+(t.city?esc(t.city)+' &bull; ':'')+testimonialDate(t.createdAt)+'</div>'+
            '</div>'+
          '</div>'+
          testimonialStatusBadge(t.status)+
        '</div>'+
        '<div class="flex items-center gap-1 mb-2">'+stars(t.rating)+'<span class="text-xs text-gray-400 ml-1.5">'+(t.rating||0)+'/5</span></div>'+
        '<p class="text-sm text-gray-600 leading-relaxed flex-1 whitespace-pre-line bg-gray-50 border border-gray-100 rounded-xl p-3.5">"'+esc(t.text)+'"</p>'+
        (t.status==='aprovado'?'<div class="text-xs text-green-600 font-medium mt-3"><i class="fas fa-globe mr-1"></i>Vis&iacute;vel no site</div>':(t.status==='pendente'?'<div class="text-xs text-amber-600 font-medium mt-3"><i class="fas fa-clock mr-1"></i>Aguardando sua aprova&ccedil;&atilde;o</div>':'<div class="text-xs text-red-500 font-medium mt-3"><i class="fas fa-eye-slash mr-1"></i>N&atilde;o exibido no site</div>'))+
        '<div class="flex items-center gap-2 mt-4 pt-4 border-t border-gray-50">'+
          (t.status!=='aprovado'?'<button onclick="setTestimonialStatus(\''+t.id+'\',\'aprovado\')" class="flex-1 bg-green-600 hover:bg-green-500 text-white text-xs font-bold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-1.5"><i class="fas fa-check"></i>'+(t.status==='pendente'?'Aprovar':'Publicar')+'</button>':'')+
          (t.status!=='rejeitado'?'<button onclick="setTestimonialStatus(\''+t.id+'\',\'rejeitado\')" class="flex-1 bg-white border border-red-200 hover:bg-red-50 text-red-600 text-xs font-bold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-1.5"><i class="fas fa-eye-slash"></i>'+(t.status==='pendente'?'Rejeitar':'Ocultar')+'</button>':'')+
          '<button onclick="deleteTestimonial(\''+t.id+'\')" title="Excluir definitivamente" class="w-10 h-[38px] flex-shrink-0 flex items-center justify-center border border-gray-200 text-gray-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 rounded-xl transition-colors"><i class="fas fa-trash text-sm"></i></button>'+
        '</div>'+
      '</div>';
    }).join('')+'</div>';
  } else {
    body='<div class="bg-white rounded-2xl border border-gray-100 p-10 text-center">'+
      '<div class="text-5xl text-gray-200 mb-3"><i class="fas fa-comments"></i></div>'+
      '<p class="text-gray-400">'+(_testiFilter==='todos'?'Nenhum depoimento recebido at&eacute; o momento.':'Nenhum depoimento neste filtro.')+'</p>'+
    '</div>';
  }
  return '<div class="p-4 md:p-8 fade-in">'+
    '<div class="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">'+
      '<div><h1 class="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2"><i class="fas fa-comment-dots text-green-600"></i>Depoimentos</h1>'+
      '<p class="text-gray-400 text-sm">Aprove as mensagens dos clientes para exibi-las na p&aacute;gina Sobre</p></div>'+
      '<button onclick="navigate(\'about\')" class="bg-white hover:bg-green-50 text-green-700 border border-green-200 font-bold px-5 py-2.5 rounded-xl transition-colors flex items-center gap-2 text-sm"><i class="fas fa-external-link-alt"></i>Ver no site</button>'+
    '</div>'+
    '<div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">'+
      testimonialStatCard('fa-hourglass-half','Aguardando',pend,'bg-amber-100 text-amber-600')+
      testimonialStatCard('fa-circle-check','Publicados',aprov,'bg-green-100 text-green-600')+
      testimonialStatCard('fa-eye-slash','Ocultos',rej,'bg-red-100 text-red-500')+
      testimonialStatCard('fa-comments','Total recebido',list.length,'bg-gray-100 text-gray-500')+
    '</div>'+
    '<div class="flex flex-wrap gap-2 mb-6">'+
      tabs.map(function(t){
        return '<button onclick="setTestiFilter(\''+t[0]+'\')" class="px-4 py-2 rounded-xl text-sm font-medium transition-colors '+
          (_testiFilter===t[0]?'bg-green-600 text-white shadow-sm':'bg-white text-gray-600 border border-gray-200 hover:border-green-300')+'">'+
          t[1]+' <span class="'+(_testiFilter===t[0]?'text-green-100':'text-gray-400')+'">'+t[2]+'</span></button>';
      }).join('')+
    '</div>'+
    body+
  '</div>';
}
function setTestimonialStatus(id,status){
  var list=DB.testimonials()||[];
  var t=list.filter(function(x){return x&&x.id===id})[0];
  if(!t) return;
  t.status=status;
  DB.setTestimonials(list);
  render();
  showToast(status==='aprovado'?'Depoimento aprovado e j&aacute; vis&iacute;vel no site!':'Depoimento ocultado do site',status==='aprovado'?'success':'info');
}
function deleteTestimonial(id){
  if(!confirm('Tem certeza que deseja excluir este depoimento? Esta a\u00e7\u00e3o n\u00e3o pode ser desfeita.')) return;
  var list=(DB.testimonials()||[]).filter(function(x){return x&&x.id!==id});
  DB.setTestimonials(list);
  render();
  showToast('Depoimento exclu\u00eddo','warn');
}

var _newsHtmlMode=false;

function newsTbBtn(label,title,onclick,extra){
  return '<button type="button" title="'+title+'" class="news-btn'+(extra?' '+extra:'')+'" onmousedown="event.preventDefault()" onclick="'+onclick+'">'+label+'</button>';
}
function newsToolbarHTML(){
  var s='<span class="news-tb-sep"></span>';
  return '<div class="news-tb">'+
    newsTbBtn('<i class="fas fa-undo"></i>','Desfazer','newsEditorExec(\'undo\')')+
    newsTbBtn('<i class="fas fa-redo"></i>','Refazer','newsEditorExec(\'redo\')')+s+
    newsTbBtn('<i class="fas fa-bold"></i>','Negrito','newsEditorExec(\'bold\')','tb-b')+
    newsTbBtn('<i class="fas fa-italic"></i>','It\u00e1lico','newsEditorExec(\'italic\')','tb-i')+
    newsTbBtn('<i class="fas fa-underline"></i>','Sublinhado','newsEditorExec(\'underline\')','tb-u')+
    newsTbBtn('<i class="fas fa-strikethrough"></i>','Riscado','newsEditorExec(\'strikeThrough\')','tb-s')+s+
    newsTbBtn('<b>H1</b>','T\u00edtulo grande','newsEditorBlock(\'h1\')')+
    newsTbBtn('<b>H2</b>','Subt\u00edtulo','newsEditorBlock(\'h2\')')+
    newsTbBtn('<b>H3</b>','Se\u00e7\u00e3o','newsEditorBlock(\'h3\')')+
    newsTbBtn('<b>P</b>','Par\u00e1grafo','newsEditorBlock(\'p\')')+s+
    newsTbBtn('<i class="fas fa-list-ul"></i>','Lista de marcadores','newsEditorExec(\'insertUnorderedList\')')+
    newsTbBtn('<i class="fas fa-list-ol"></i>','Lista numerada','newsEditorExec(\'insertOrderedList\')')+
    newsTbBtn('<i class="fas fa-quote-left"></i>','Cita\u00e7\u00e3o','newsEditorBlock(\'blockquote\')')+s+
    newsTbBtn('<i class="fas fa-link"></i>','Inserir link','newsEditorLink()')+
    newsTbBtn('<i class="fas fa-cloud-upload-alt"></i>','Enviar imagem do dispositivo','document.getElementById(\'news-editor-img\').click()')+
    newsTbBtn('<i class="fas fa-globe"></i>','Inserir imagem por URL','newsEditorInsertImageUrl()')+
    newsTbBtn('<i class="fab fa-youtube"></i>','Inserir v\u00eddeo do YouTube','newsEditorInsertYoutube()')+s+
    newsTbBtn('<i class="fas fa-align-left"></i>','Alinhar \u00e0 esquerda','newsEditorExec(\'justifyLeft\')')+
    newsTbBtn('<i class="fas fa-align-center"></i>','Centralizar','newsEditorExec(\'justifyCenter\')')+
    newsTbBtn('<i class="fas fa-align-right"></i>','Alinhar \u00e0 direita','newsEditorExec(\'justifyRight\')')+s+
    newsTbBtn('<i class="fas fa-minus"></i>','Linha divis\u00f3ria','newsEditorExec(\'insertHorizontalRule\')')+s+
    '<button type="button" id="news-source-toggle" title="C\u00f3digo HTML" class="news-btn" onmousedown="event.preventDefault()" onclick="toggleNewsEditorMode()"><i class="fas fa-code"></i></button>'+
    '</div>';
}

function newsEditorExec(cmd,val){
  var ed=document.getElementById('news-editor');
  if(!ed) return;
  ed.focus();
  try{document.execCommand('styleWithCSS',false,false)}catch(e){}
  try{document.execCommand(cmd,false,val||null)}catch(e){}
  newsEditorSync();
  updateNewsPreview();
  updateNewsToolbar();
}
function newsEditorBlock(tag){
  var ed=document.getElementById('news-editor');
  if(!ed) return;
  ed.focus();
  var ok=false;
  try{ok=document.execCommand('formatBlock',false,'<'+tag+'>')}catch(e){}
  if(!ok){try{ok=document.execCommand('formatBlock',false,tag)}catch(e2){}}
  newsEditorSync();
  updateNewsPreview();
  updateNewsToolbar();
}
function newsEditorLink(){
  var u=prompt('URL do link (https://...):','https://');
  if(u===null) return;
  if(!String(u).trim()){showToast('Informe uma URL v\u00e1lida','warn');return}
  newsEditorExec('createLink',String(u).trim());
}
function newsEditorInsertImageUrl(){
  var u=prompt('URL da imagem (https://...):\nDica: use imagens de hospedagem est\u00e1vel (URL p\u00fablica).');
  if(!u||!String(u).trim()) return;
  newsEditorExec('insertImage',String(u).trim());
}
function handleNewsEditorImage(input){
  var f=input.files&&input.files[0];
  input.value='';
  if(!f) return;
  if(f.type.indexOf('image/')!==0){showToast('Somente arquivos de imagem','warn');return}
  showToast('Enviando imagem, aguarde...');
  compressImage(f,function(dataUrl){
    uploadProductImage(dataUrl,'noticias').then(function(url){
      newsEditorExec('insertImage',url);
      showToast('Imagem inserida no conte\u00fado');
    });
  });
}
function newsEditorInsertYoutube(){
  var u=prompt('URL do v\u00eddeo do YouTube:\nEx: https://www.youtube.com/watch?v=...');
  if(!u||!String(u).trim()) return;
  var id=ytEmbedId(u);
  if(!id){showToast('URL de v\u00eddeo inv\u00e1lida','warn');return}
  var html='<p><iframe src="https://www.youtube.com/embed/'+id+'" title="V\u00eddeo do YouTube" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></p>';
  var ed=document.getElementById('news-editor');
  if(!ed) return;
  ed.focus();
  try{document.execCommand('styleWithCSS',false,false)}catch(e){}
  try{document.execCommand('insertHTML',false,html)}catch(e){}
  newsEditorSync();
  updateNewsPreview();
  updateNewsToolbar();
}
function newsEditorSync(){
  var ed=document.getElementById('news-editor');
  var ta=document.getElementById('news-content');
  if(!ed||!ta) return;
  ta.value=ed.innerHTML;
  var st=document.getElementById('news-editor-status');
  if(st){
    var words=(ed.innerText||'').replace(/\s+/g,' ').trim().split(' ').filter(Boolean).length;
    st.textContent=words+' palavra'+(words===1?'':'s');
  }
}
function updateNewsToolbar(){
  var ed=document.getElementById('news-editor');
  if(!ed||!ed.isContentEditable) return;
  var map={bold:'tb-b',italic:'tb-i',underline:'tb-u',strikeThrough:'tb-s'};
  Object.keys(map).forEach(function(cmd){
    var btn=document.querySelector('.news-btn.'+map[cmd]);
    if(!btn) return;
    try{ if(document.queryCommandState(cmd)) btn.classList.add('active'); else btn.classList.remove('active'); }catch(e){}
  });
}
function newsEditorSetup(content){
  var ed=document.getElementById('news-editor');
  var ta=document.getElementById('news-content');
  if(!ed||!ta) return;
  ed.innerHTML=content?newsToHtml(content):'';
  ta.value=ed.innerHTML;
  _newsHtmlMode=false;
  ed.hidden=false;
  ta.hidden=true;
  var hint=document.getElementById('news-editor-hint');
  if(hint) hint.textContent='Editor visual';
  var bt=document.getElementById('news-source-toggle');
  if(bt) bt.innerHTML='<i class="fas fa-code"></i>';
  updateNewsToolbar();
  newsEditorSync();
  updateNewsPreview();
}
function toggleNewsEditorMode(){
  var ed=document.getElementById('news-editor');
  var ta=document.getElementById('news-content');
  var hint=document.getElementById('news-editor-hint');
  var bt=document.getElementById('news-source-toggle');
  if(!ed||!ta) return;
  if(_newsHtmlMode){
    ed.innerHTML=sanitizeHtml(ta.value||'');
    ed.hidden=false;
    ta.hidden=true;
    _newsHtmlMode=false;
    if(hint) hint.textContent='Editor visual';
    if(bt) bt.innerHTML='<i class="fas fa-code"></i>';
    updateNewsToolbar();
  } else {
    ta.value=ed.innerHTML;
    ed.hidden=true;
    ta.hidden=false;
    _newsHtmlMode=true;
    if(hint) hint.textContent='Modo HTML / markdown';
    if(bt) bt.innerHTML='<i class="fas fa-eye"></i>';
  }
  newsEditorSync();
  updateNewsPreview();
}

// ============================================================
// IMAGE UPLOAD (img/produtos)
// ============================================================
let _pendingImages = [];
let _existingImages = [];
let _existingThumbs = [];
let _focalPoints = [];
let _focalIdx = 0;

function compressImage(file, cb){
  var reader=new FileReader();
  reader.onload=function(e){
    var img=new Image();
    img.onload=function(){
      function render(max,quality){
        var w=img.width,h=img.height;
        if(w>max||h>max){
          var ratio=Math.min(max/w,max/h);
          w=Math.round(w*ratio);h=Math.round(h*ratio);
        }
        var canvas=document.createElement('canvas');
        canvas.width=w;canvas.height=h;
        var ctx=canvas.getContext('2d');
        ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);
        ctx.drawImage(img,0,0,w,h);
        // WebP quando o navegador suportar (arquivos bem menores que JPEG);
        // se nao, cai para JPEG mantendo a mesma qualidade visual.
        var webp=canvas.toDataURL('image/webp',quality);
        if(webp.indexOf('data:image/webp')===0) return webp;
        return canvas.toDataURL('image/jpeg',quality);
      }
      var full=render(900,0.8);
      var thumb=render(480,0.75);
      cb(full,file.name,thumb);
    };
    img.onerror=function(){cb(e.target.result,file.name,'')};
    img.src=e.target.result;
  };
  reader.readAsDataURL(file);
}

// Le o blob de uma referencia local "idb:" (para recuperar fotos antigas).
function loadMediaBlobRaw(ref,cb){
  var id=String(ref||'').indexOf('idb:')===0?ref.slice(4):null;
  if(!id){cb(null);return}
  openMediaDB(function(db){
    if(!db){cb(null);return}
    try{
      var tx=db.transaction('media','readonly');
      var rq=tx.objectStore('media').get(id);
      rq.onsuccess=function(){var rec=rq.result;cb(rec&&rec.blob?rec.blob:null)};
      rq.onerror=function(){cb(null)};
    }catch(e){cb(null)}
  });
}
function blobToDataURL(blob,cb){
  try{
    if(blob&&!blob.type) blob=new Blob([blob],{type:'image/jpeg'});
    var r=new FileReader();
    r.onload=function(){cb(r.result||'')};
    r.onerror=function(){cb('')};
    r.readAsDataURL(blob);
  }catch(e){cb('')}
}
// Converte uma referencia local "idb:" de volta para data URL (base64),
// para poder ser reenviada ao Storage.
function idbRefToDataURL(ref,cb){
  loadMediaBlobRaw(ref,function(blob){
    if(!blob){cb('');return}
    blobToDataURL(blob,cb);
  });
}

// Envia uma imagem (data URL) para o Firebase Storage e retorna a URL publica.
// IMPORTANTE: nunca troca a foto por uma referencia local "idb:". Se o Storage
// falhar ou a rede demorar demais, devolve o proprio data URL: a imagem segue
// funcionando em TODOS os aparelhos (como nas versoes anteriores). Se o upload
// terminar so depois do prazo, onLate(url) avisa para atualizar o produto com
// a URL definitiva em segundo plano.
async function uploadProductImage(src,folder,onLate,basePath){
  src=String(src||'');
  if(src.indexOf('idb:')===0){
    var resolved=await new Promise(function(resolve){ idbRefToDataURL(src,resolve) });
    if(resolved) src=resolved;
  }
  if(src.indexOf('data:')!==0) return src;
  await ensureFirebaseStorage();
  if(!window.firebase || !firebase.storage) return src;
  return new Promise(function(resolve){
    var done=false;
    function finish(v){ if(done)return; done=true; resolve(v); }
    function fallback(){ finish(src); }
    try{
      var m=src.match(/^data:image\/([a-zA-Z0-9.+-]+)/);
      var ext=(m&&m[1])?m[1].replace(/[^a-z0-9]/gi,'')||'jpg':'jpg';
      var name=('img'+Date.now()+'-'+Math.random().toString(36).slice(2,7)+'.'+ext);
      // basePath permite reaproveitar o mesmo upload para pastas fora de
      // img/produtos (ex.: img/promocoes).
      var sr=firebase.storage().ref((basePath||('img/produtos/'+folder))+'/'+name);
      var mime='image/'+(ext==='jpg'||ext==='jpeg'?'jpeg':ext);
      Promise.resolve(sr.putString(src,'data_url',{
        contentType:mime,
        // Nomes de arquivo sao unicos; o conteudo da URL nunca muda.
        // Cache longo evita rebaixar a mesma foto em cada visita.
        cacheControl:'public, max-age=31536000, immutable'
      }))
        .then(function(){ return sr.getDownloadURL(); })
        .then(function(url){
          if(!done){ finish(url); return; }
          if(onLate){ try{ onLate(url); }catch(e){} }
        })
        .catch(function(err){
          console.error('FB storage upload',err);
          fallback();
        });
      // Internet lenta: nao prende o cadastro esperando o upload; a imagem
      // segue valida (base64) e a URL final entra assim que o envio terminar.
      setTimeout(function(){ if(!done) fallback(); }, 30000);
    }catch(err){
      console.error('FB storage upload',err);
      fallback();
    }
  });
}

function uploadProductImages(images,folder){
  return Promise.all(images.map(function(src){return uploadProductImage(src,folder)}));
}

function handleImageSelect(input){
  Array.from(input.files||[]).forEach(function(f){
    if(f.type.indexOf('image/')!==0) return;
    compressImage(f,function(src,name,thumb){
      _pendingImages.push({name:name,src:src,thumb:thumb||''});
      if(_focalPoints.length<_existingImages.length+_pendingImages.length) _focalPoints.push(null);
      renderImagePreviews();
      renderFocalEditor();
    });
  });
  input.value='';
}

function handleImageDrop(e){
  e.preventDefault();
  var files=Array.from(e.dataTransfer.files||[]).filter(function(f){return f.type.indexOf('image/')===0});
  files.forEach(function(f){
    compressImage(f,function(src,name,thumb){
      _pendingImages.push({name:name,src:src,thumb:thumb||''});
      if(_focalPoints.length<_existingImages.length+_pendingImages.length) _focalPoints.push(null);
      renderImagePreviews();
      renderFocalEditor();
    });
  });
  if(!files.length) showToast('Somente arquivos de imagem','warn');
}

function renderImagePreviews(){
  var c=document.getElementById('image-preview');
  if(!c) return;
  c.innerHTML='';
  function delImage(gi){
    if(!_focalPoints)_focalPoints=[];
    if(gi<_existingImages.length){_existingImages.splice(gi,1);if(_existingThumbs.length>gi)_existingThumbs.splice(gi,1);}
    else{_pendingImages.splice(gi-_existingImages.length,1);}
    if(_focalPoints.length>gi)_focalPoints.splice(gi,1);
    var total=_existingImages.length+_pendingImages.length;
    if(_focalIdx>=total)_focalIdx=Math.max(0,total-1);
    renderImagePreviews();
    renderFocalEditor();
    syncFocal();
    syncImages();
  }
  // Chips usam miniaturas (480px) quando disponiveis: previews leves em vez de
  // dezenas de data URLs de 900px no editor.
  var all=_existingImages.map(function(u,i){return _existingThumbs[i]||u}).concat(_pendingImages.map(function(x){return x.thumb||x.src}));
  all.forEach(function(url,gi){
    var chip=document.createElement('div');
    chip.className='img-chip'+(gi===_focalIdx?' selected':'');
    chip.title='Clique para definir o foco desta foto';
    chip.style.cursor='pointer';
    var img=document.createElement('img');img.src=url;
    var del=document.createElement('button');del.type='button';del.className='del-chip';
    del.innerHTML='<i class="fas fa-times"></i>';
    del.onclick=function(e){e.stopPropagation();delImage(gi)};
    chip.onclick=function(){_focalIdx=gi;renderImagePreviews();renderFocalEditor()};
    chip.appendChild(img);
    if(_focalPoints&&_focalPoints[gi]){var mk=document.createElement('div');mk.className='chip-marker';chip.appendChild(mk);}
    chip.appendChild(del);c.appendChild(chip);
  });
  var add=document.createElement('div');
  add.className='img-chip primary flex items-center justify-center cursor-pointer hover:bg-green-50 transition-colors';
  add.innerHTML='<i class="fas fa-plus text-green-500 text-lg"></i>';
  add.onclick=function(){document.getElementById('image-upload').click()};
  c.appendChild(add);
  syncImages();
}

function renderFocalEditor(){
  var cp=document.getElementById('focal-panel');
  if(!cp) return;
  var all=_existingImages.concat(_pendingImages.map(function(x){return x.src}));
  var url=all[_focalIdx];
  if(!url){cp.classList.add('hidden');return;}
  cp.classList.remove('hidden');
  var img=document.getElementById('focal-img');
  var mk=document.getElementById('focal-marker');
  if(!img||!mk) return;
  img.src=url;
  var f=_focalPoints&&_focalPoints[_focalIdx];
  if(f&&typeof f.x==='number'&&f.x>=0&&f.x<=100&&typeof f.y==='number'&&f.y>=0&&f.y<=100){
    img.style.objectPosition=f.x+'% '+f.y+'%';
    mk.style.left=f.x+'%';mk.style.top=f.y+'%';mk.classList.remove('hidden');
  } else {
    img.style.objectPosition='50% 50%';
    mk.classList.add('hidden');
  }
  syncFocal();
}

function pickFocal(e){
  var img=document.getElementById('focal-img');
  if(!img||!img.src) return;
  var r=img.getBoundingClientRect();
  if(!r.width||!r.height) return;
  var x=Math.max(0,Math.min(100,Math.round((e.clientX-r.left)/r.width*100)));
  var y=Math.max(0,Math.min(100,Math.round((e.clientY-r.top)/r.height*100)));
  if(!_focalPoints)_focalPoints=[];
  _focalPoints[_focalIdx]={x:x,y:y};
  img.style.objectPosition=x+'% '+y+'%';
  var mk=document.getElementById('focal-marker');
  if(mk){mk.style.left=x+'%';mk.style.top=y+'%';mk.classList.remove('hidden');}
  var chips=document.querySelectorAll('#image-preview .img-chip');
  if(chips[_focalIdx]){
    var exists=chips[_focalIdx].querySelector('.chip-marker');
    if(!exists){var cm=document.createElement('div');cm.className='chip-marker';chips[_focalIdx].appendChild(cm);}
  }
  syncFocal();
}

function resetFocal(){
  if(_focalPoints)_focalPoints[_focalIdx]=null;
  var img=document.getElementById('focal-img');
  var mk=document.getElementById('focal-marker');
  if(img)img.style.objectPosition='50% 50%';
  if(mk)mk.classList.add('hidden');
  var chips=document.querySelectorAll('#image-preview .img-chip');
  if(chips[_focalIdx]){var m=chips[_focalIdx].querySelector('.chip-marker');if(m)m.remove();}
  syncFocal();
}

function syncFocal(){
  var h=document.getElementById('focal-final');
  if(!h) return;
  h.value=(_focalPoints||[]).map(function(f){return f&&typeof f.x==='number'?f.x+','+f.y:''}).join('|');
}

function syncImages(){
  var h=document.getElementById('images-final');
  if(!h) return;
  var all=_existingImages.concat(_pendingImages.map(function(x){return x.src}));
  h.value=JSON.stringify(all);
  // Campo espelho das miniaturas: mesma ordem das imagens completas (null
  // quando o item nao tem versao leve).
  var th=document.getElementById('thumbs-final');
  if(th){
    var thumbs=_existingThumbs.slice(0);
    _pendingImages.forEach(function(x){thumbs.push(x.thumb||null)});
    while(thumbs.length<all.length)thumbs.push(null);
    th.value=JSON.stringify(thumbs.slice(0,all.length));
  }
  if(_focalPoints.length<all.length) while(_focalPoints.length<all.length)_focalPoints.push(null);
  syncFocal();
}

function initProductImages(id){
  _pendingImages=[];
  var p=id?DB.products().find(function(x){return x.id===id}):null;
  _existingImages=p?(p.images||[]):[];
  _existingThumbs=(p&&Array.isArray(p.thumbs))?p.thumbs.slice():[];
  while(_existingThumbs.length<_existingImages.length)_existingThumbs.push(null);
  _focalPoints=(p&&p.focalPoints&&p.focalPoints.length)?p.focalPoints.slice():[];
  _focalIdx=0;
  renderImagePreviews();
  renderFocalEditor();
}

function toggleImageMode(){
  var um=document.getElementById('upload-mode');
  var umt=document.getElementById('url-mode');
  var tog=document.getElementById('img-mode-toggle');
  if(!um||!umt||!tog) return;
  var isUrl=!um.classList.contains('hidden');
  um.classList.toggle('hidden',isUrl);
  umt.classList.toggle('hidden',!isUrl);
  tog.innerHTML=isUrl?'<i class="fas fa-cloud-upload-alt mr-1"></i>Usar upload de arquivos':'<i class="fas fa-link mr-1"></i>Usar URL manual';
  syncImages();
  if(!isUrl) renderFocalEditor();
}

// ============================================================
// ADMIN: PRODUCT FORM
// ============================================================
function renderProductForm(id){
  const p=id?DB.products().find(function(x){return x.id===id}):null;
  function v(key){return p?p[key]||'':''}
  return'<div class="p-4 md:p-8 fade-in max-w-3xl">'+
    '<div class="flex items-center gap-3 mb-6">'+
      '<button onclick="switchAdminSection(\'products\')" class="text-gray-400 hover:text-gray-700 transition-colors"><i class="fas fa-arrow-left text-lg"></i></button>'+
      '<div><h1 class="text-xl md:text-2xl font-bold text-gray-900">'+(p?'Editar':'Novo')+' Produto</h1><p class="text-gray-400 text-sm">'+(p?'SKU: '+p.sku:'Preencha os dados do produto')+'</p></div>'+
    '</div>'+
    '<form onsubmit="saveProduct(event,\''+(id||'')+'\')" class="space-y-6">'+
      '<div class="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100">'+
        '<h3 class="font-bold text-gray-800 mb-4">Informacoes Basicas</h3>'+
        '<div class="grid grid-cols-2 gap-3">'+
          '<div class="col-span-2"><label class="text-sm text-gray-600 mb-1 block">Nome do Produto *</label>'+
            '<input name="name" required value="'+v('name')+'" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="Ex: Racao Caes Adultos 15kg"></div>'+
          '<div><label class="text-sm text-gray-600 mb-1 block">Categoria *</label>'+
            '<select name="category" required class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 outline-none bg-white cursor-pointer">'+
              '<option value="">Selecione...</option>'+
              getCategories().map(function(c){return '<option '+(v('category')===c?'selected':'')+'>'+c+'</option>'}).join('')+
            '</select></div>'+
          '<div><label class="text-sm text-gray-600 mb-1 block">Marca</label>'+
            '<input name="brand" value="'+v('brand')+'" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="Ex: Royal Canin"></div>'+
          '<div><label class="text-sm text-gray-600 mb-1 block">Especie Animal</label>'+
            '<select name="species" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 outline-none bg-white cursor-pointer">'+
              '<option value="">Nao se aplica</option>'+
              ALL_SPECIES.map(function(s){return '<option '+(v('species')===s?'selected':'')+'>'+s+'</option>'}).join('')+
            '</select></div>'+
          '<div><label class="text-sm text-gray-600 mb-1 block">Unidade (kg, ml, un, l)</label>'+
            '<input name="unitType" value="'+v('unitType')+'" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="Ex: kg, ml, un, l"></div>'+
          '<div><label class="text-sm text-gray-600 mb-1 block">Quantidade por Unidade</label>'+
            '<input name="unitQty" type="number" step="0.1" min="0" value="'+v('unitQty')+'" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="Ex: 15"></div>'+
          '<div><label class="text-sm text-gray-600 mb-1 block">SKU *</label>'+
            '<input name="sku" required value="'+v('sku')+'" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="EX-001"></div>'+
          '<div><label class="text-sm text-gray-600 mb-1 block">Preco (R$)</label>'+
            '<input name="price" type="number" step="0.01" min="0" value="'+v('price')+'" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="(opcional)"></div>'+
          '<div><label class="text-sm text-gray-600 mb-1 block">Preco Original (R$)</label>'+
            '<input name="originalPrice" type="number" step="0.01" min="0" value="'+v('originalPrice')+'" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="(opcional)"></div>'+
          '<div><label class="text-sm text-gray-600 mb-1 block">Estoque</label>'+
            '<input name="stock" type="number" min="0" value="'+v('stock')+'" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="(opcional)"></div>'+
          '<div><label class="text-sm text-gray-600 mb-1 block">Tags (separadas por virgula)</label>'+
            '<input name="tags" value="'+(p?p.tags.join(', '):'')+'" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none" placeholder="caes, premium, 15kg"></div>'+
          '<div class="col-span-2">'+
            '<div class="flex items-center justify-between mb-2"><label class="text-sm text-gray-600 block font-medium">Fotos do Produto</label>'+
              '<button type="button" onclick="toggleImageMode()" id="img-mode-toggle" class="text-xs text-green-600 hover:text-green-800 font-medium transition-colors"><i class="fas fa-link mr-1"></i>Usar URL manual</button></div>'+
            '<div id="upload-mode">'+
              '<div id="upload-zone" onclick="document.getElementById(\'image-upload\').click()" ondrop="handleImageDrop(event)" ondragover="event.preventDefault()"'+
                ' class="border-2 border-dashed border-green-300 bg-green-50/50 rounded-xl p-6 text-center cursor-pointer hover:border-green-500 hover:bg-green-50 transition-all group">'+
                '<i class="fas fa-cloud-upload-alt text-4xl text-green-400 group-hover:text-green-600 transition-colors mb-2 block"></i>'+
                '<p class="text-sm font-medium text-gray-700 mb-1">Arraste imagens aqui ou clique para selecionar</p>'+
                '<p class="text-xs text-gray-400">PNG, JPG ou JPEG &mdash; varias imagens de uma vez</p>'+
              '</div>'+
              '<input type="file" id="image-upload" accept="image/*" multiple class="hidden" onchange="handleImageSelect(this)">'+
              '<div id="image-preview" class="flex flex-wrap gap-3 mt-4"></div>'+
              '<div id="focal-panel" class="mt-5 hidden">'+
                '<p class="text-xs font-medium text-gray-600 mb-1">Foco da foto <span class="text-gray-400 font-normal">(opcional: clique na foto para definir o corte. Sem foco, a imagem aparece inteira e centralizada no anuncio e destaque)</span></p>'+
                '<div class="flex flex-col sm:flex-row sm:items-start gap-4">'+
                  '<div class="relative shrink-0" id="focal-stage">'+
                    '<img id="focal-img" src="" alt="" onclick="pickFocal(event)" class="w-52 h-52 md:w-56 md:h-56 rounded-xl border-2 border-green-200 bg-gray-100 cursor-crosshair select-none" style="object-fit:cover">'+
                    '<div id="focal-marker" class="pointer-events-none absolute w-6 h-6 -ml-3 -mt-3 rounded-full border-2 border-white shadow-md hidden z-10" style="background:rgba(22,163,74,.85)"></div>'+
                  '</div>'+
                  '<div class="text-xs text-gray-500 space-y-2 sm:pt-1">'+
                    '<p><i class="fas fa-crosshairs text-green-500 mr-1"></i>Clique no ponto de foco: a imagem sera centralizada com o ponto marcado no destaque e anuncio.</p>'+
                    '<p><i class="fas fa-images text-green-500 mr-1"></i>Selecione uma miniatura abaixo para ajustar o foco de cada foto.</p>'+
                    '<button type="button" onclick="resetFocal()" class="inline-flex items-center bg-gray-100 hover:bg-gray-200 text-gray-600 px-3 py-1.5 rounded-lg font-medium transition-colors"><i class="fas fa-undo mr-1"></i>Limpar / Centralizar</button>'+
                  '</div>'+
                '</div>'+
              '</div>'+
            '</div>'+
            '<div id="url-mode" class="hidden">'+
              '<textarea id="images-url-input" rows="2" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none resize-none" placeholder="https://...">'+(p?p.images.filter(function(i){return i.indexOf('img/produtos')!==0}).join('\n'):'')+'</textarea>'+
            '</div>'+
            '<input type="hidden" id="images-final" name="images" value="'+(p?p.images.join('\\n'):'')+'">'+
            '<input type="hidden" id="thumbs-final" name="thumbs" value="'+(p&&Array.isArray(p.thumbs)?JSON.stringify(p.thumbs).replace(/"/g,'&quot;'):'[]')+'">'+
            '<input type="hidden" id="focal-final" name="focalPoints" value="'+(p&&p.focalPoints?p.focalPoints.map(function(f){return f?f.x+','+f.y:''}).join('|'):'')+'">'+
            '<div id="images-url-fallback" class="hidden"></div>'+
            '<div id="upload-msg" class="text-xs mt-2"></div>'+
          '</div>'+
          '<div class="col-span-2">'+
            '<div class="flex items-center justify-between mb-1"><label class="text-sm text-gray-600">Descricao *</label>'+
              '<button type="button" onclick="openCopilotDescGen()" class="text-xs bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg transition-colors"><i class="fas fa-robot mr-1.5"></i>Gerar com Copilot IA</button></div>'+
            '<textarea name="description" id="desc-textarea" rows="6" required oninput="refreshDescPreview()" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none resize-y" placeholder="Descreva o produto em detalhes...">'+v('description')+'</textarea>'+
            '<div class="flex items-center justify-between gap-3 mt-2">'+
              '<p class="text-xs text-gray-400 leading-snug">Separe parágrafos com uma linha em branco. Use <strong>-</strong> ou <strong>✔</strong> para listas e <strong>**texto**</strong> para negrito.</p>'+
              '<button type="button" id="desc-preview-btn" onclick="toggleDescPreview()" class="shrink-0 text-xs text-green-700 hover:text-green-800 font-semibold"><i class="fas fa-eye mr-1"></i>Pré-visualizar</button>'+
            '</div>'+
            '<div id="desc-preview" class="hidden mt-3 rounded-xl border border-green-100 bg-gray-50 p-4"></div>'+
          '</div>'+
          '<div class="col-span-2"><label class="text-sm text-gray-600 mb-1 block">Informacoes Tecnicas</label>'+
            '<textarea name="techInfo" rows="2" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none resize-none" placeholder="Ex: Proteina 26% | Omega 3: 0.3%">'+(p?p.techInfo||'':'')+'</textarea></div>'+
        '</div>'+
        '<div class="mt-4 flex items-center gap-6 flex-wrap">'+
          '<label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" name="featured" '+(p&&p.featured?'checked':'')+' class="w-4 h-4 rounded accent-green-500"><span class="text-sm text-gray-700">Produto em Destaque</span></label>'+
          '<label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" name="active" '+(!p||p.active?'checked':'')+' class="w-4 h-4 rounded accent-green-500"><span class="text-sm text-gray-700">Produto Ativo</span></label>'+
          '<label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" name="prescription" '+(p&&p.prescription?'checked':'')+' class="w-4 h-4 rounded accent-green-500"><span class="text-sm text-gray-700">Exige Receita Veterinaria</span></label>'+
        '</div>'+
      '</div>'+
      '<div class="flex gap-4">'+
        '<button type="submit" class="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-3.5 rounded-xl transition-all hover:shadow-lg"><i class="fas fa-save mr-2"></i>'+(p?'Salvar Alteracoes':'Criar Produto')+'</button>'+
        '<button type="button" onclick="switchAdminSection(\'products\')" class="px-6 py-3.5 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-600 font-medium transition-colors">Cancelar</button>'+
      '</div>'+
    '</form>'+
  '</div>';
}

function toggleDescPreview(){
  var ta=document.getElementById('desc-textarea');
  var box=document.getElementById('desc-preview');
  var btn=document.getElementById('desc-preview-btn');
  if(!ta||!box) return;
  var opening=box.classList.contains('hidden');
  box.classList.toggle('hidden',!opening);
  if(btn) btn.innerHTML=opening?'<i class="fas fa-eye-slash mr-1"></i>Ocultar pré-visualização':'<i class="fas fa-eye mr-1"></i>Pré-visualizar';
  if(opening) refreshDescPreview();
}
function refreshDescPreview(){
  var ta=document.getElementById('desc-textarea');
  var box=document.getElementById('desc-preview');
  if(!ta||!box||box.classList.contains('hidden')) return;
  var html=productDescriptionHtml(ta.value);
  box.innerHTML=html?'<div class="product-desc">'+html+'</div>':'<p class="text-sm text-gray-400">A pré-visualização aparece aqui.</p>';
}
function saveProduct(e,id,retried){
  try{
    e.preventDefault();
    const f=new FormData(e.target);
    const products=DB.products();
    // Produto leve (indice): busca o documento completo antes de gravar, para
    // nao sobrescrever descricao/fotos extras com os campos da versao de grade.
    if(id&&!retried){
      var cur=products.find(function(x){return x.id===id});
      if(cur&&cur._idx){
        showToast('Buscando dados completos do produto...','info');
        DB._loadProduct(id).then(function(){
          var form=e.target;
          saveProduct({preventDefault:function(){},target:form},id,true);
        });
        return;
      }
    }
    var rawImages=f.get('images');
    var images=[];
    try{images=JSON.parse(rawImages)||[]}catch{images=[];}
    if(!images.length&&rawImages){
      images=rawImages.split('\n').map(function(t){return t.trim()}).filter(Boolean);
    }
    if(!images.length){images=['https://picsum.photos/seed/'+genId()+'/600/500'];}
    // Miniaturas (480px) alinhadas as imagens completas; null onde nao existe.
    var rawThumbs=f.get('thumbs');
    var thumbs=[];
    try{thumbs=JSON.parse(rawThumbs)||[]}catch{thumbs=[];}
    if(!Array.isArray(thumbs)) thumbs=[];
    while(thumbs.length<images.length) thumbs.push(null);
    thumbs=thumbs.slice(0,images.length);
    var folder=id||('p'+genId());
    var focalParts=(f.get('focalPoints')||'').split('|');
    var focalPoints=images.map(function(url,i){
      var part=(focalParts[i]||'').trim();
      if(!part) return null;
      var c=part.split(',');
      var x=parseFloat(c[0]),y=parseFloat(c[1]);
      return (isNaN(x)||isNaN(y))?null:{x:x,y:y};
    });
    var tagsVal=f.get('tags');
    var wantFeatured=f.get('featured')==='on';
    var featured=wantFeatured;
    if(wantFeatured){
      var featuredCount=featuredProductCount(id);
      if(featuredCount>=7){
        featured=false;
        showToast('Limite de 7 produtos em destaque atingido. Destaque n\u00e3o marcado. Desligue um em Destaques > Produtos.','warn');
      }
    }
    const data={
      name:f.get('name'),category:f.get('category'),sku:f.get('sku'),brand:f.get('brand')||null,
      species:f.get('species')||null,unitType:f.get('unitType')||'un',unitQty:parseFloat(f.get('unitQty'))||1,
      price:f.get('price')?parseFloat(f.get('price')):null,
      originalPrice:f.get('originalPrice')?parseFloat(f.get('originalPrice')):null,
      stock:f.get('stock')?parseInt(f.get('stock')):null,
      tags:tagsVal?tagsVal.split(',').map(function(t){return t.trim()}).filter(Boolean):[],
      images:images,
      thumbs:thumbs,
      focalPoints:focalPoints,
      description:f.get('description'),techInfo:f.get('techInfo')||'',
      featured:featured,active:f.get('active')==='on',prescription:f.get('prescription')==='on',
    };
    if(id){
      const idx=products.findIndex(function(x){return x.id===id});
      if(idx>=0) products[idx]=Object.assign({},products[idx],data);
      showToast('Produto atualizado com sucesso!');
    } else {
      products.unshift(Object.assign({id:folder},data,{rating:0,reviews:0,createdAt:new Date().toISOString()}));
      showToast('Produto criado com sucesso!');
    }
    DB.setProducts(products);
    switchAdminSection('products');
    storeImagesAsync(folder,images,thumbs);
  }catch(err){
    console.error('saveProduct',err);
    showToast('Erro ao salvar o produto: '+(err&&err.message||'desconhecido'),'error');
  }
}

function storeImagesAsync(folder,images,thumbs){
  images=Array.isArray(images)?images:[];
  thumbs=Array.isArray(thumbs)?thumbs:[];
  // Sobe para o Storage tudo que ainda e local: data URLs (fotos novas) e
  // refs "idb:" (fotos de versoes anteriores que nao chegaram a subir).
  var needsUpload=function(a){return a.some(function(i){var s=String(i||'');return s.indexOf('data:')===0||s.indexOf('idb:')===0})};
  if(!needsUpload(images)&&!needsUpload(thumbs)) return;
  // Upload lento que terminou depois do prazo: quando a URL definitiva chegar,
  // substitui o base64 no produto sem sobrescrever fotos alteradas depois.
  function onLate(key,index){
    return function(url){
      if(!url||String(url).indexOf('data:')===0||String(url).indexOf('idb:')===0) return;
      try{
        const cur=DB.products();
        const i=cur.findIndex(function(p){return p&&p.id===folder});
        if(i<0) return;
        const arr=Array.isArray(cur[i][key])?cur[i][key].slice():[];
        if(String(arr[index]||'').indexOf('data:')!==0) return;
        arr[index]=url;
        cur[i][key]=arr;
        DB.setProducts(cur);
      }catch(e){ console.error('saveProduct bg image late',e); }
    };
  }
  // Versoes completas e leves sobem em paralelo; se o Storage falhar, a foto
  // permanece em base64 (funciona em todos os aparelhos).
  Promise.all([
    Promise.all(images.map(function(src,j){return uploadProductImage(src,folder,onLate('images',j))})),
    Promise.all(thumbs.map(function(src,j){return src?uploadProductImage(src,folder,onLate('thumbs',j)):Promise.resolve(null)}))
  ]).then(function(res){
    try{
      const uploaded=res[0], uploadedThumbs=res[1];
      const cur=DB.products();
      const i=cur.findIndex(function(p){return p&&p.id===folder});
      if(i<0) return;
      const changed=uploaded.some(function(u,j){return u!==images[j]})||uploadedThumbs.some(function(u,j){return u!==(thumbs[j]||null)});
      if(!changed) return;
      cur[i].images=uploaded;
      cur[i].thumbs=uploadedThumbs;
      DB.setProducts(cur);
    }catch(e){
      console.error('saveProduct bg images',e);
    }
  });
}

// ============================================================
// REPARO DE FOTOS (refs locais "idb:" gravadas por engano)
// Quando o upload ao Storage falhava/demorava, a versao anterior trocava a
// foto por uma ref "idb:" presa ao aparelho, deixando a imagem quebrada em
// todos os lugares. Aqui as fotos locais ainda presentes no IndexedDB sao
// reenviadas ao Storage e os produtos sao corrigidos automaticamente. Roda
// apenas no painel administrativo, no aparelho que enviou as fotos.
// ============================================================
var _mediaRepairRunning=false;
var _mediaRepairLastAt=0;
function repairProductsMedia(){
  if(_mediaRepairRunning) return;
  if(Date.now()-_mediaRepairLastAt<60000) return;
  if(typeof indexedDB==='undefined') return;
  if(!isAdmRole(DB.currentUser())) return;
  var found={};
  DB.products().forEach(function(p){
    if(!p||!p.id) return;
    ['images','thumbs'].forEach(function(key){
      var arr=Array.isArray(p[key])?p[key]:[];
      arr.forEach(function(ref){
        if(String(ref||'').indexOf('idb:')===0) found[p.id]=1;
      });
    });
  });
  var ids=Object.keys(found);
  if(!ids.length) return;
  _mediaRepairRunning=true;
  _mediaRepairLastAt=Date.now();
  console.info('Agrovel: fotos locais encontradas em '+ids.length+' produto(s). Reenviando ao Storage...');
  showToast('Reenviando fotos locais para a nuvem...','info');
  var chain=Promise.resolve();
  // Produtos do indice leve precisam do documento completo antes de regravar,
  // senao o salvamento ignora as fotos (merge parcial).
  ids.forEach(function(pid){
    chain=chain.then(function(){
      var p=DB.products().find(function(x){return x&&x.id===pid});
      if(p&&p._idx) return DB._loadProduct(pid).catch(function(){});
      return null;
    });
  });
  chain.then(function(){
    // Recoleta as refs locais apos baixar os documentos completos.
    var jobs=[];
    DB.products().forEach(function(p){
      if(!p||!p.id||!found[p.id]||p._idx) return;
      ['images','thumbs'].forEach(function(key){
        var arr=Array.isArray(p[key])?p[key]:[];
        arr.forEach(function(ref,i){
          if(String(ref||'').indexOf('idb:')===0) jobs.push({id:p.id,key:key,index:i,ref:ref});
        });
      });
    });
    if(!jobs.length){ _mediaRepairRunning=false; return; }
    var pending=jobs.length, fixed=0;
    function step(){
      pending--;
      if(pending>0) return;
      _mediaRepairRunning=false;
      if(fixed) showToast(fixed+' foto(s) reenviada(s) e corrigida(s) com sucesso!');
      console.info('Agrovel: reparo de fotos concluido ('+fixed+'/'+jobs.length+').');
    }
    jobs.forEach(function(job){
      idbRefToDataURL(job.ref,function(dataUrl){
        if(!dataUrl){ step(); return; }
        uploadProductImage(dataUrl,job.id).then(function(url){
          if(url&&String(url).indexOf('data:')!==0&&String(url).indexOf('idb:')!==0){
            try{
              const cur=DB.products();
              const i=cur.findIndex(function(x){return x&&x.id===job.id});
              if(i>=0&&!cur[i]._idx){
                const arr=Array.isArray(cur[i][job.key])?cur[i][job.key].slice():[];
                if(arr[job.index]===job.ref){
                  arr[job.index]=url;
                  cur[i][job.key]=arr;
                  DB.setProducts(cur);
                  deleteMediaBlob(job.ref);
                  fixed++;
                }
              }
            }catch(e){ console.error('repair media apply',e); }
          }
          step();
        }).catch(function(){ step(); });
      });
    });
  }).catch(function(e){ console.error('repair media',e); _mediaRepairRunning=false; });
}

// ============================================================
// ADMIN: ORDERS
// ============================================================
function renderAdminOrders(){
  const orders=DB.orders();
  const statuses=['todos','pendente','processando','enviado','entregue','cancelado'];
  return'<div class="p-4 md:p-8 fade-in">'+
    '<div class="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">'+
      '<div><h1 class="text-xl md:text-2xl font-bold text-gray-900">Pedidos</h1><p class="text-gray-400 text-sm">'+orders.length+' pedidos no total</p></div>'+
    '</div>'+
    '<div class="flex gap-2 mb-5 overflow-x-auto pb-2">'+
      statuses.map(function(s){return '<button onclick="filterOrdersByStatus(\''+s+'\')" id="ostatus-'+s+'"'+
        'class="px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors '+(s==='todos'?'bg-green-600 text-white':'bg-white text-gray-600 border border-gray-200 hover:border-green-300')+'">'+
        (s.charAt(0).toUpperCase()+s.slice(1))+
        ' <span class="ml-1 text-xs">('+(s==='todos'?orders.length:orders.filter(function(o){return o.status===s}).length)+')</span>'+
      '</button>'}).join('')+
    '</div>'+
    '<div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-x-auto">'+
      '<table class="w-full min-w-[700px]">'+
        '<thead class="bg-gray-50 border-b border-gray-100">'+
          '<tr><th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Pedido</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Cliente</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Data</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Total</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Pagamento</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>'+
          '<th class="px-5 py-4 text-center text-xs font-semibold text-gray-500 uppercase">Acoes</th></tr>'+
        '</thead>'+
        '<tbody id="orders-tbody">'+
          orders.map(function(o){return '<tr class="border-b border-gray-50 hover:bg-green-50/30 transition-colors" data-status="'+o.status+'">'+
            '<td class="px-5 py-4"><span class="text-sm font-mono font-bold text-gray-700">#'+o.id.slice(-6).toUpperCase()+'</span></td>'+
            '<td class="px-5 py-4"><div class="text-sm font-medium text-gray-800">'+o.customerName+'</div><div class="text-xs text-gray-400">'+o.items.length+' item(s)</div></td>'+
            '<td class="px-5 py-4 text-sm text-gray-600">'+formatDate(o.createdAt)+'</td>'+
            '<td class="px-5 py-4 text-sm font-bold text-green-700">'+fmt(o.total)+'</td>'+
            '<td class="px-5 py-4"><span class="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full capitalize">'+o.payment+'</span></td>'+
            '<td class="px-5 py-4">'+
              '<select onchange="updateOrderStatus(\''+o.id+'\',this.value)" class="text-xs border border-gray-200 rounded-lg px-2 py-1.5 outline-none focus:border-green-500 bg-white cursor-pointer capitalize">'+
                ['pendente','processando','enviado','entregue','cancelado'].map(function(s){return '<option value="'+s+'" '+(o.status===s?'selected':'')+'>'+(s.charAt(0).toUpperCase()+s.slice(1))+'</option>'}).join('')+
              '</select>'+
            '</td>'+
            '<td class="px-5 py-4"><button onclick="viewOrderDetail(\''+o.id+'\')" class="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 transition-colors mx-auto"><i class="fas fa-eye text-sm"></i></button></td>'+
          '</tr>'}).join('')+
        '</tbody>'+
      '</table>'+
    '</div>'+
  '</div>';
}

function filterOrdersByStatus(status){
  document.querySelectorAll('[id^=ostatus-]').forEach(function(btn){
    btn.className=btn.className.replace(/bg-green-600 text-white/g,'bg-white text-gray-600 border border-gray-200 hover:border-green-300');
  });
  const active=document.getElementById('ostatus-'+status);
  if(active) active.className=active.className.replace('bg-white text-gray-600 border border-gray-200 hover:border-green-300','bg-green-600 text-white');
  document.querySelectorAll('#orders-tbody tr').forEach(function(row){
    row.style.display=(status==='todos'||row.dataset.status===status)?'':'none';
  });
}

function updateOrderStatus(id,status){
  const orders=DB.orders();const o=orders.find(function(x){return x.id===id});
  if(o){o.status=status;DB.setOrders(orders);showToast('Status atualizado: '+status);}
}

function viewOrderDetail(id){
  const o=DB.orders().find(function(x){return x.id===id});if(!o) return;
  const html='<div class="fixed inset-0 flex items-center justify-center z-50 px-4">'+
    '<div class="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative">'+
      '<button onclick="this.closest(\'.fixed\').remove()" class="absolute top-4 right-4 text-gray-400 hover:text-gray-700"><i class="fas fa-times text-lg"></i></button>'+
      '<h3 class="font-bold text-lg mb-1">Pedido #'+o.id.slice(-6).toUpperCase()+'</h3>'+
      '<p class="text-sm text-gray-400 mb-4">'+formatDate(o.createdAt)+' '+statusBadge(o.status)+'</p>'+
      '<div class="space-y-2 mb-4 border-t border-b border-gray-100 py-4">'+
        o.items.map(function(item){return '<div class="flex justify-between text-sm"><span class="text-gray-700">'+item.name+' <span class="text-gray-400">x'+item.qty+'</span></span><span class="font-medium">'+fmt(item.price*item.qty)+'</span></div>'}).join('')+
      '</div>'+
      '<div class="space-y-1 text-sm mb-4">'+
        '<div class="flex justify-between text-gray-600"><span>Subtotal</span><span>'+fmt(o.subtotal)+'</span></div>'+
        '<div class="flex justify-between text-gray-600"><span>Frete</span><span>'+(o.shipping===0?'Gratis':fmt(o.shipping))+'</span></div>'+
        '<div class="flex justify-between font-bold text-base"><span>Total</span><span class="text-green-700">'+fmt(o.total)+'</span></div>'+
      '</div>'+
      '<div class="bg-gray-50 rounded-xl p-3 text-sm text-gray-600">'+
        '<strong>Cliente:</strong> '+o.customerName+'<br>'+
        '<strong>Pagamento:</strong> '+o.payment+
        (o.address?'<br><strong>Endereco:</strong> '+(o.address.street||'')+' '+(o.address.number||'')+', '+(o.address.city||'')+' - '+(o.address.state||''):'')+
      '</div>'+
    '</div>'+
  '</div>';
  document.body.insertAdjacentHTML('beforeend',html);
}

// ============================================================
// ADMIN: CUSTOMERS
// ============================================================
function renderAdminCustomers(){
  const customers=DB.customers();
  return'<div class="p-4 md:p-8 fade-in">'+
    '<div class="flex items-center justify-between mb-6">'+
      '<div><h1 class="text-xl md:text-2xl font-bold text-gray-900">Clientes</h1><p class="text-gray-400 text-sm">'+customers.length+' clientes cadastrados</p></div>'+
    '</div>'+
    '<div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-x-auto">'+
      '<table class="w-full min-w-[600px]">'+
        '<thead class="bg-gray-50 border-b border-gray-100">'+
          '<tr><th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Cliente</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Contato</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Localizacao</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Pedidos</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Total Gasto</th>'+
          '<th class="px-5 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Desde</th></tr>'+
        '</thead>'+
        '<tbody>'+
          customers.sort(function(a,b){return b.totalSpent-a.totalSpent}).map(function(c){return '<tr class="border-b border-gray-50 hover:bg-green-50/30 transition-colors">'+
            '<td class="px-5 py-4"><div class="flex items-center gap-3"><div class="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center font-bold text-green-700 text-sm">'+c.name.charAt(0)+'</div>'+
              '<div class="font-medium text-gray-900 text-sm">'+c.name+'</div></div></td>'+
            '<td class="px-5 py-4"><div class="text-sm text-gray-700">'+c.email+'</div><div class="text-xs text-gray-400">'+c.phone+'</div></td>'+
            '<td class="px-5 py-4 text-sm text-gray-600">'+c.city+' - '+c.state+'</td>'+
            '<td class="px-5 py-4"><span class="text-sm font-bold text-gray-800">'+c.orders.length+'</span><span class="text-xs text-gray-400 ml-1">pedidos</span></td>'+
            '<td class="px-5 py-4 text-sm font-bold text-green-700">'+fmt(c.totalSpent)+'</td>'+
            '<td class="px-5 py-4 text-sm text-gray-400">'+formatDate(c.createdAt)+'</td>'+
          '</tr>'}).join('')+
        '</tbody>'+
      '</table>'+
    '</div>'+
  '</div>';
}

// ============================================================
// ADMIN: COPILOT PAGE
// ============================================================
function renderCopilotPage(){
  const orders=DB.orders();const products=DB.products();const totalRev=orders.reduce(function(s,o){return s+o.total},0);
  const delivered=orders.filter(function(o){return o.status==='entregue'});
  const topProducts=getTopProducts();
  return'<div class="p-4 md:p-8 fade-in">'+
    '<div class="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 sm:mb-8 gap-4">'+
      '<div><h1 class="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-3"><div class="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white"><i class="fas fa-robot"></i></div>Copilot IA</h1>'+
      '<p class="text-gray-400 text-sm mt-1">Gere descricoes e analise o desempenho da loja</p></div>'+
    '</div>'+
    '<div class="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 mb-8">'+
      '<div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">'+
        '<h3 class="font-bold text-gray-800 mb-1 flex items-center gap-2"><i class="fas fa-magic text-emerald-500"></i>Gerador de Descricoes</h3>'+
        '<p class="text-xs text-gray-400 mb-5">Gere descricoes profissionais para seus produtos agropecuarios</p>'+
        '<div class="space-y-4">'+
          '<div><label class="text-sm text-gray-600 mb-1.5 block">Nome do Produto</label>'+
            '<input id="cp-name" type="text" placeholder="Ex: Racao Premium Caes Adultos" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 outline-none text-sm"></div>'+
          '<div><label class="text-sm text-gray-600 mb-1.5 block">Categoria</label>'+
            '<select id="cp-cat" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-emerald-400 outline-none bg-white cursor-pointer text-sm">'+
              '<option value="">Selecione...</option>'+
              getCategories().map(function(c){return '<option>'+c+'</option>'}).join('')+
            '</select></div>'+
          '<div><label class="text-sm text-gray-600 mb-1.5 block">Caracteristicas (opcional)</label>'+
            '<input id="cp-features" type="text" placeholder="Ex: proteina 26%, omega 3 e 6..." class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 outline-none text-sm"></div>'+
          '<button onclick="runCopilotDesc()" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2"><i class="fas fa-robot"></i>Gerar Descricao com IA</button>'+
        '</div>'+
        '<div id="cp-output" class="mt-4 hidden">'+
          '<label class="text-sm text-gray-600 mb-1.5 block font-medium">Descricao Gerada:</label>'+
          '<div id="cp-text" class="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-sm text-gray-700 leading-relaxed min-h-[80px]"></div>'+
          '<div class="flex gap-2 mt-3">'+
            '<button onclick="copyDesc()" class="flex-1 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 rounded-lg transition-colors"><i class="fas fa-copy mr-1"></i>Copiar</button>'+
            '<button onclick="usedInForm()" class="flex-1 text-xs bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded-lg transition-colors"><i class="fas fa-arrow-right mr-1"></i>Usar no formulario</button>'+
          '</div>'+
        '</div>'+
      '</div>'+
      '<div class="bg-gradient-to-br from-green-700 to-emerald-800 rounded-2xl p-6 text-white">'+
        '<h3 class="font-bold mb-1 flex items-center gap-2"><i class="fas fa-lightbulb text-yellow-300"></i>Insights de IA</h3>'+
        '<p class="text-green-200 text-xs mb-5">Analise automatica do desempenho da loja</p>'+
        '<div id="ai-insights">'+generateInsights(orders,products)+'</div>'+
        '<button onclick="refreshInsights()" class="mt-4 w-full bg-white/20 hover:bg-white/30 text-white text-xs font-medium py-2.5 rounded-xl transition-colors"><i class="fas fa-sync-alt mr-1.5"></i>Atualizar Analise</button>'+
      '</div>'+
    '</div>'+
    '<div class="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6 mb-6 md:mb-8">'+
      '<div class="lg:col-span-2 bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100">'+
        '<h3 class="font-bold text-gray-800 mb-4 text-sm md:text-base">Evolucao de Receita - Ultimos 6 Meses</h3>'+
        '<div class="h-48 md:h-auto"><canvas id="copilot-rev-chart" height="90"></canvas></div>'+
      '</div>'+
      '<div class="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-gray-100">'+
        '<h3 class="font-bold text-gray-800 mb-4 text-sm md:text-base">Receita por Categoria</h3>'+
        '<div class="h-48 md:h-auto"><canvas id="cat-chart" height="180"></canvas></div>'+
      '</div>'+
    '</div>'+
    '<div class="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">'+
      '<div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">'+
        '<h3 class="font-bold text-gray-800 mb-4"><i class="fas fa-trophy text-amber-500 mr-2"></i>Top Produtos por Receita</h3>'+
        '<div class="space-y-3">'+
          topProducts.map(function(tp,i){return '<div class="flex items-center gap-3">'+
            '<div class="w-7 h-7 '+(i===0?'bg-amber-400':i===1?'bg-gray-300':i===2?'bg-amber-700':'bg-gray-100')+' rounded-full flex items-center justify-center text-white text-xs font-bold">'+(i+1)+'</div>'+
            '<div class="flex-1 min-w-0"><div class="text-sm font-medium text-gray-800 truncate">'+tp.name+'</div>'+
            '<div class="flex items-center gap-2 mt-0.5"><div class="h-1.5 bg-amber-400 rounded-full" style="width:'+Math.round(tp.revenue/topProducts[0].revenue*100)+'%"></div></div></div>'+
            '<div class="text-sm font-bold text-green-700 whitespace-nowrap">'+fmt(tp.revenue)+'</div>'+
          '</div>'}).join('')+
        '</div>'+
      '</div>'+
      '<div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">'+
        '<h3 class="font-bold text-gray-800 mb-4"><i class="fas fa-filter text-blue-500 mr-2"></i>Metricas de Desempenho</h3>'+
        '<div class="space-y-4">'+
          [
            {label:'Taxa de Entrega',val:Math.round(delivered.length/orders.length*100)+'%',color:'bg-green-500',desc:'pedidos entregues'},
            {label:'Ticket Medio',val:fmt(totalRev/orders.length),color:'bg-amber-500',desc:'por pedido'},
            {label:'Produtos Ativos',val:products.filter(function(p){return p.active}).length,color:'bg-blue-500',desc:'em estoque'},
            {label:'Receita Total',val:fmt(totalRev),color:'bg-emerald-500',desc:'todos os tempos'},
          ].map(function(m){return '<div class="flex items-center justify-between p-3 bg-gray-50 rounded-xl">'+
            '<div class="flex items-center gap-3"><div class="w-3 h-3 rounded-full '+m.color+'"></div>'+
            '<div><div class="text-sm font-medium text-gray-700">'+m.label+'</div><div class="text-xs text-gray-400">'+m.desc+'</div></div></div>'+
            '<div class="text-base font-bold text-gray-900">'+m.val+'</div>'+
          '</div>'}).join('')+
        '</div>'+
      '</div>'+
    '</div>'+
  '</div>';
}

function getTopProducts(){
  const orders=DB.orders();
  const map={};
  orders.forEach(function(o){o.items.forEach(function(item){
    if(!map[item.productId]) map[item.productId]={productId:item.productId,name:item.name,qty:0,revenue:0};
    map[item.productId].qty+=item.qty;
    map[item.productId].revenue+=item.price*item.qty;
  })});
  return Object.values(map).sort(function(a,b){return b.revenue-a.revenue}).slice(0,6);
}

function generateInsights(orders,products){
  const totalRev=orders.reduce(function(s,o){return s+o.total},0);
  const avgTicket=totalRev/orders.length;
  const lowStock=products.filter(function(p){return p.stock<=3&&p.active});
  const pending=orders.filter(function(o){return o.status==='pendente'});
  const top=getTopProducts();
  const insights=[
    {icon:'📈',text:'Receita total de <strong>'+fmt(totalRev)+'</strong> com ticket medio de <strong>'+fmt(avgTicket)+'</strong>.'},
    {icon:'🏆',text:'<strong>'+(top[0]?.name||'N/A')+'</strong> e seu produto mais vendido. Considere aumentar o estoque.'},
    lowStock.length>0?{icon:'⚠️',text:'<strong>'+lowStock.length+' produto(s)</strong> com estoque critico. Reposicao urgente!'}:
    {icon:'✅',text:'Estoque saudavel em todos os produtos.'},
    pending.length>0?{icon:'🔔',text:'<strong>'+pending.length+' pedido(s)</strong> pendentes aguardando processamento.'}:
    {icon:'🎉',text:'Nenhum pedido pendente!'},
  ];
  return insights.map(function(i){return '<div class="flex gap-3 mb-3 bg-white/10 rounded-xl p-3"><span class="text-lg">'+i.icon+'</span><p class="text-sm text-green-100 leading-relaxed">'+i.text+'</p></div>'}).join('');
}

function refreshInsights(){
  document.getElementById('ai-insights').innerHTML=generateInsights(DB.orders(),DB.products());
  showToast('Insights atualizados!','info');
}

function initCopilotChart(){
  ensureChartJS().then(function(){
  const orders=DB.orders();
  const months=['Jul','Ago','Set','Out','Nov','Dez'];
  const monthRevenues=[7,8,9,10,11,12].map(function(m){
    return orders.filter(function(o){return new Date(o.createdAt).getMonth()+1===m}).reduce(function(s,o){return s+o.total},0)
  });
  const ctx1=document.getElementById('copilot-rev-chart');
  if(ctx1) new Chart(ctx1,{type:'line',data:{labels:months,datasets:[{label:'Receita',data:monthRevenues,borderColor:'rgb(5,150,105)',backgroundColor:'rgba(5,150,105,0.1)',borderWidth:3,fill:true,tension:0.4,pointBackgroundColor:'rgb(5,150,105)',pointRadius:5}]},options:{responsive:true,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{callback:function(v){return'R$'+v.toLocaleString('pt-BR')}}}}}});
  const catRev={};
  orders.forEach(function(o){o.items.forEach(function(item){
    const p=DB.products().find(function(x){return x.id===item.productId});
    if(p){catRev[p.category]=(catRev[p.category]||0)+item.price*item.qty;}
  })});
  const ctx2=document.getElementById('cat-chart');
  if(ctx2) new Chart(ctx2,{type:'pie',data:{labels:Object.keys(catRev),datasets:[{data:Object.values(catRev),backgroundColor:['#f59e0b','#10b981','#3b82f6','#8b5cf6','#f97316','#ef4444','#ec4899','#14b8a6'],borderWidth:0}]},options:{responsive:true,plugins:{legend:{position:'bottom',labels:{font:{size:11},padding:8}}}}});
  }).catch(function(e){console.error('Chart.js copilot',e)});
}

// ============================================================
// COPILOT: DESCRIPTION GENERATOR (Agrovel Templates)
// ============================================================
const COPILOT_TEMPLATES = {
  'Racoes':[
    '{name} e uma racao de alta qualidade formulada com ingredientes selecionados para garantir a nutricao ideal. {features}Produzida com rigoroso controle de qualidade, oferece equilibrio de proteinas, vitaminas e minerais essenciais para o desenvolvimento e a saude do animal.',
    '{name} oferece a nutricao completa que seu animal merece. {features}Formula balanceada com ingredientes premium que promovem saude digestiva, pelagem brilhante e energia para o dia a dia. Produto com procedencia e qualidade garantidas.',
  ],
  'Medicamentos':[
    '{name} e um medicamento veterinario de alta eficacia, desenvolvido com tecnologia avancada para garantir a saude e o bem-estar dos animais. {features}Segue rigorosos padroes de qualidade e seguranca, com registro no MAPA.',
    '{name} oferece tratamento eficaz e seguro. {features}Produto de marca reconhecida no mercado veterinario, com estudos clinicos que comprovam sua eficacia. Conserve em local fresco e protegido da luz.',
  ],
  'Equipamentos':[
    '{name} foi projetado para atender as necessidades do produtor rural com durabilidade e eficiencia. {features}Fabricado com materiais de alta resistencia, garantindo longa vida util mesmo em condicoes adversas de trabalho.',
    '{name} e a ferramenta ideal para o dia a dia no campo. {features}Com design funcional e materiais resistentes, oferece a performance que o produtor precisa. Faca ja o seu pedido!',
  ],
  'Ferramentas':[
    '{name} e fabricada em aco de alta qualidade com tratamento termico para maior resistencia e durabilidade. {features}Cabo ergonomico que proporciona conforto e seguranca durante o uso prolongado.',
    '{name} une tradicao e tecnologia para oferecer o melhor desempenho no campo. {features}Projetada para suportar as condicoes mais exigentes de trabalho rural.',
  ],
  'Sementes':[
    '{name} sao sementes selecionadas com alto vigor germinativo e pureza geneticas. {features}Ideal para altas produtividades, com resistencia a doencas e adaptabilidade a diferentes condicoes climaticas.',
    '{name} oferece o potencial genetico que sua lavoura precisa. {features}Sementes certificadas com alto indice de germinacao e pureza, garantindo uma lavoura produtiva e saudavel.',
  ],
  'Fertilizantes':[
    '{name} e um fertilizante de alta qualidade formulado para fornecer os nutrientes essenciais que suas plantas precisam. {features}Com liberacao balanceada de nutrientes, proporciona desenvolvimento vigoroso e altas produtividades.',
    '{name} e a solucao completa para nutricao de suas culturas. {features}Formula premium com macro e micronutrientes essenciais para o desenvolvimento saudavel das plantas.',
  ],
  'Pet Shop':[
    '{name} foi desenvolvido com materiais seguros e resistentes para o bem-estar do seu pet. {features}Produto de alta qualidade que proporciona conforto, diversao e saude para seu animal de estimacao.',
    '{name} e o acessorio ideal para cuidar do seu melhor amigo. {features}Feito com materiais atoxicos e design pensado no conforto e seguranca do seu pet.',
  ],
  'EPIs':[
    '{name} oferece a protecao que voce precisa para o trabalho rural com conforto e durabilidade. {features}Fabricado com materiais de alta resistencia seguindo as normas de seguranca do trabalho.',
    '{name} e o equipamento de protecao ideal para o dia a dia no campo. {features}Certificado e aprovado, proporciona seguranca sem abrir mao do conforto durante toda a jornada de trabalho.',
  ],
};

let _generatedDesc='';

function runCopilotDesc(){
  const name=document.getElementById('cp-name').value.trim();
  const cat=document.getElementById('cp-cat').value;
  const features=document.getElementById('cp-features').value.trim();
  if(!name||!cat){showToast('Preencha o nome e a categoria','warn');return}
  const output=document.getElementById('cp-output');
  const textEl=document.getElementById('cp-text');
  output.classList.remove('hidden');
  textEl.innerHTML='<span class="typing-cursor text-emerald-400">Gerando descricao com IA...</span>';
  const templates=COPILOT_TEMPLATES[cat]||COPILOT_TEMPLATES['Racoes'];
  const tpl=templates[Math.floor(Math.random()*templates.length)];
  const featStr=features?', com '+features+', ':' ';
  const result=tpl.replace(/{name}/g,name).replace(/{features}/g,featStr);
  _generatedDesc=result;
  let i=0;let txt='';
  const interval=setInterval(function(){
    if(i<result.length){txt+=result[i];textEl.innerHTML=txt+'<span class="typing-cursor">▍</span>';i++;}
    else{textEl.innerHTML=result;clearInterval(interval);}
  },15);
}

function copyDesc(){if(_generatedDesc)navigator.clipboard.writeText(_generatedDesc).then(function(){showToast('Descricao copiada!')})}
function usedInForm(){const ta=document.getElementById('desc-textarea');if(ta&&_generatedDesc){ta.value=_generatedDesc;closeAllPanels();showToast('Descricao aplicada ao formulario!')}}

function openCopilotDescGen(){
  if(State.adminSection==='product-form'){
    const formName=document.querySelector('[name=name]');
    const formCat=document.querySelector('[name=category]');
    if(formName) document.getElementById('cp-name').value=formName.value;
    if(formCat) document.getElementById('cp-cat').value=formCat.value;
  }
  State.copilotTab='desc';switchCopilotTab('desc');
  openCopilotPanel();
}

function openCopilotPanel(){
  const ov=document.getElementById('overlay');const cp=document.getElementById('copilot-panel');
  renderCopilotPanelContent();
  ov.classList.remove('hidden');ov.style.opacity='0';
  setTimeout(function(){ov.style.opacity='1'},10);
  cp.classList.add('open');
}

function switchCopilotTab(tab){
  State.copilotTab=tab;
  document.getElementById('tab-desc').className='flex-1 py-3 text-sm font-medium '+(tab==='desc'?'text-green-700 border-b-2 border-green-600 bg-green-50':'text-gray-500 hover:text-green-700');
  document.getElementById('tab-analytics').className='flex-1 py-3 text-sm font-medium '+(tab==='analytics'?'text-green-700 border-b-2 border-green-600 bg-green-50':'text-gray-500 hover:text-green-700');
  renderCopilotPanelContent();
}

function renderCopilotPanelContent(){
  const el=document.getElementById('copilot-content');
  if(!el) return;
  if(State.copilotTab==='desc'){
    el.innerHTML='<h3 class="font-semibold text-gray-800 mb-4">Gerar Descricao Automatica</h3>'+
    '<div class="space-y-4">'+
      '<div><label class="text-sm text-gray-600 mb-1.5 block">Nome do Produto *</label>'+
        '<input id="cp-panel-name" type="text" placeholder="Ex: Racao Premium Caes" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-emerald-400 outline-none text-sm"></div>'+
      '<div><label class="text-sm text-gray-600 mb-1.5 block">Categoria *</label>'+
        '<select id="cp-panel-cat" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-emerald-400 outline-none bg-white text-sm cursor-pointer">'+
          '<option value="">Selecione...</option>'+
          getCategories().map(function(c){return '<option>'+c+'</option>'}).join('')+
        '</select></div>'+
      '<div><label class="text-sm text-gray-600 mb-1.5 block">Caracteristicas</label>'+
        '<input id="cp-panel-features" type="text" placeholder="proteina 26%, omega 3..." class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-emerald-400 outline-none text-sm"></div>'+
      '<button onclick="runCopilotPanelDesc()" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3.5 rounded-xl transition-all"><i class="fas fa-robot mr-2"></i>Gerar Descricao</button>'+
    '</div>'+
    '<div id="cp-panel-output" class="mt-5 hidden">'+
      '<label class="text-sm font-semibold text-gray-700 block mb-2">Descricao Gerada:</label>'+
      '<div id="cp-panel-text" class="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-sm text-gray-700 leading-relaxed min-h-24"></div>'+
      '<div class="flex gap-2 mt-3">'+
        '<button onclick="copyPanelDesc()" class="flex-1 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-lg transition-colors"><i class="fas fa-copy mr-1.5"></i>Copiar</button>'+
        '<button onclick="applyPanelDescToForm()" class="flex-1 text-xs bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-lg transition-colors"><i class="fas fa-check mr-1.5"></i>Aplicar no Formulario</button>'+
      '</div>'+
    '</div>';
  } else {
    const orders=DB.orders();const products=DB.products();const totalRev=orders.reduce(function(s,o){return s+o.total},0);const topP=getTopProducts();
    el.innerHTML='<h3 class="font-semibold text-gray-800 mb-4">Analise de Desempenho</h3>'+
    '<div class="grid grid-cols-2 gap-3 mb-5">'+
      [
        {l:'Receita Total',v:fmt(totalRev),c:'text-green-600'},
        {l:'Pedidos',v:orders.length,c:'text-blue-600'},
        {l:'Ticket Medio',v:fmt(totalRev/orders.length),c:'text-amber-600'},
        {l:'Clientes',v:DB.customers().length,c:'text-emerald-600'},
      ].map(function(m){return '<div class="bg-gray-50 rounded-xl p-3 text-center"><div class="text-xs text-gray-400 mb-1">'+m.l+'</div><div class="font-bold '+m.c+'">'+m.v+'</div></div>'}).join('')+
    '</div>'+
    '<div class="mb-4"><div class="text-sm font-semibold text-gray-700 mb-3">Top Produtos</div>'+
      topP.slice(0,5).map(function(p,i){return '<div class="flex justify-between items-center py-2 border-b border-gray-100 text-sm"><span class="text-gray-600">'+(i+1)+'. '+p.name.slice(0,25)+'...</span><span class="font-bold text-green-700">'+fmt(p.revenue)+'</span></div>'}).join('')+
    '</div>'+
    generateInsights(orders,products);
  }
}

let _panelDesc='';
function runCopilotPanelDesc(){
  const name=document.getElementById('cp-panel-name').value.trim();
  const cat=document.getElementById('cp-panel-cat').value;
  const features=document.getElementById('cp-panel-features').value.trim();
  if(!name||!cat){showToast('Preencha nome e categoria','warn');return}
  const output=document.getElementById('cp-panel-output');const textEl=document.getElementById('cp-panel-text');
  output.classList.remove('hidden');textEl.innerHTML='<span class="text-emerald-400">Gerando...</span>';
  const templates=COPILOT_TEMPLATES[cat]||COPILOT_TEMPLATES['Racoes'];
  const tpl=templates[Math.floor(Math.random()*templates.length)];
  const featStr=features?', com '+features+', ':' ';
  const result=tpl.replace(/{name}/g,name).replace(/{features}/g,featStr);
  _panelDesc=result;
  let i=0;let txt='';
  const intv=setInterval(function(){
    if(i<_panelDesc.length){txt+=_panelDesc[i];textEl.innerHTML=txt+'▍';i++;}
    else{textEl.innerHTML=_panelDesc;clearInterval(intv);}
  },12);
}
function copyPanelDesc(){if(_panelDesc)navigator.clipboard.writeText(_panelDesc).then(function(){showToast('Copiado!')})}
function applyPanelDescToForm(){const ta=document.getElementById('desc-textarea');if(ta&&_panelDesc){ta.value=_panelDesc;closeAllPanels();showToast('Descricao aplicada!');_generatedDesc=_panelDesc}else{showToast('Abra o formulario de produto primeiro','warn')}}

// ============================================================
// CARGA INICIAL - resiliente a internet lenta
// (nunca exibir dados de exemplo quando o Firebase falha/lento;
//  tambem nunca exibir erro apenas por a conexao estar demorando)
// ============================================================
let _fbInitDone=false;
function ensureFirebaseApp(){
  if(_fbInitDone) return;
  if(firebase.apps&&firebase.apps.length) return;
  firebase.initializeApp(firebaseConfig);
  _fbInitDone=true;
}
// Persistencia offline do Firestore (IndexedDB do proprio SDK): complemento do
// cache proprio do site. Com ela o SDK guarda os documentos localmente e os
// acessos seguintes leem do disco, baixando do servidor apenas o que mudou.
// Best-effort: em navegador sem IndexedDB ou com outra aba ja usando a
// persistencia (multi-abas), o SDK rejeita e o site segue normal (sem cache).
let _fsInstance=null, _fsPersistenceTried=false;
function firestoreWithPersistence(){
  if(_fsInstance) return _fsInstance;
  _fsInstance=firebase.firestore();
  if(!_fsPersistenceTried){
    _fsPersistenceTried=true;
    // Long-polling forcado: o transporte padrao (streaming) depende de "pings"
    // do canal que adblockers/extensoes de privacidade bloqueiam
    // (ERR_BLOCKED_BY_CLIENT), travando o catalogo no meio do download. O
    // long-polling usa apenas requisicoes XHR normais e evita esse bloqueio.
    try{
      _fsInstance.settings({experimentalForceLongPolling:true,experimentalAutoDetectLongPolling:false});
    }catch(e){ try{ console.warn('Firestore: ajuste de transporte indisponivel', e); }catch(e2){} }
    try{
      _fsInstance.enablePersistence().then(function(){
        try{ console.info('Firestore: persistencia offline ativa (IndexedDB)'); }catch(e){}
      }).catch(function(err){
        try{ console.warn('Firestore: persistencia offline indisponivel ('+((err&&err.code)||err)+')'); }catch(e){}
      });
    }catch(e){
      try{ console.warn('Firestore: persistencia offline indisponivel', e); }catch(e2){}
    }
  }
  return _fsInstance;
}
// Auth e Storage sao carregados sob demanda (so sao usados em login/admin),
// reduzindo ~170KB de JS no carregamento inicial do catalogo.
var _fbModuleCache={};
function loadFirebaseModule(name,src){
  if(_fbModuleCache[name]) return _fbModuleCache[name];
  _fbModuleCache[name]=new Promise(function(resolve){
    var existing=document.querySelector('script[data-fbmod="'+name+'"]');
    if(existing){
      existing.addEventListener('load',function(){resolve()});
      existing.addEventListener('error',function(){resolve()});
      if(existing.dataset&&existing.dataset.loaded==='1') resolve();
      return;
    }
    var s=document.createElement('script');
    s.src=src;s.async=true;s.setAttribute('data-fbmod',name);
    s.onload=function(){ if(s.dataset)s.dataset.loaded='1'; resolve(); };
    s.onerror=function(){ delete _fbModuleCache[name]; resolve(); };
    document.head.appendChild(s);
  });
  return _fbModuleCache[name];
}
function ensureFirebaseAuth(){ return loadFirebaseModule('auth','https://www.gstatic.com/firebasejs/9.23.0/firebase-auth-compat.js'); }
function ensureFirebaseStorage(){ return loadFirebaseModule('storage','https://www.gstatic.com/firebasejs/9.23.0/firebase-storage-compat.js'); }

// Carga dos dados sem timeout rígido: com conexao lenta o site continua
// tentando e re-renderiza automaticamente quando os dados chegam.
// Erro so e exibido se o Firebase realmente falhar (nao por demora).
function refreshData(showToastOnError){
  var slowTimer=null;
  if(showToastOnError){
    slowTimer=setTimeout(function(){
      slowTimer=null;
      // Só avisa se a grade ainda estiver VAZIA: quando a vitrine inicial ja
      // apareceu, a demora restante e invisivel para o usuario e o aviso so
      // assusta ("site lento") sem necessidade.
      var gridEmpty=false;
      try{ gridEmpty=State.view==='catalog'&&getFilteredProducts().length===0; }catch(e){}
      if(gridEmpty) showToast('Internet lenta... ainda carregando o catálogo.','warn');
    },8000);
  }
  var productId=State.view==='product'?State.productId:'';
  // FASE 1 concluida (popup + carrossel): renderiza sem esperar o catalogo.
  function onStageReady(){
    if(State.view==='catalog'){
      if(document.getElementById('catalog-grid-area')) updateCatalogResults(true);
      else render();
    }else if(State.view==='blog'||State.view==='blog-post'||State.view==='admin'){
      render();
    }
    renderCategoryNavs();
  }
  return DB._loadCritical(markPromoDataReady,onStageReady).then(function(){
    if(slowTimer){clearTimeout(slowTimer);slowTimer=null;}
    if(State.view==='catalog'){
      if(document.getElementById('catalog-grid-area')) updateCatalogResults(true);
      else render();
    }else if(State.view==='blog'||State.view==='blog-post'||State.view==='admin'){
      render();
    }
    return productId?DB._loadProduct(productId):Promise.resolve(false);
  }).then(function(){
    if(State.view==='product'&&State.productId===productId) render();
    renderCategoryNavs();
    return {};
  }).catch(function(e){
    if(slowTimer){clearTimeout(slowTimer);slowTimer=null;}
    console.error('Firebase init error', e);
    DB._markLoadError('init');
    DB.setLoading(false);
    if(showToastOnError) setTimeout(function(){showToast('Erro ao conectar ao Firebase. Verifique sua conexao/internet.','error')},10);
    return {};
  });
}
async function retryCatalogLoad(){
  var btn=document.getElementById('catalog-retry-btn');
  if(btn){btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i> Carregando...';}
  try{
    ensureFirebaseApp();
    const db=firestoreWithPersistence();
    DB._setFire(db);
    try{ if(window.Bombastico) Bombastico.init(); }catch(e){}
    DB.setLoading(true);
    DB._clearLoadError();
    await refreshData(true);
    // Reinicia a FASE 3 (mais visualizados + restante do catalogo).
    try{ DB._startCatalog(); }catch(e){}
  }catch(e){
    console.error('Firebase retry error',e);
    DB._markLoadError('init');
  }
  // Se o catalogo ainda esta carregando em segundo plano, mantem o skeleton;
  // o primeiro lote libera a tela automaticamente via notifyProductsGrew().
  if(DB.loadError()) DB.setLoading(false);
  if(State.view==='catalog'||State.view==='product'||State.view==='admin') render();
  else navigate('catalog');
  if(btn) btn.disabled=false;
  DB._loadBackground().then(function(){
    if(State.view==='catalog'&&(DB.filters()||{}).sort==='views') notifyProductsGrew();
  }).catch(function(){});
}

// ============================================================
// INIT
// ============================================================
window.addEventListener('DOMContentLoaded', async function(){
  if('serviceWorker' in navigator){
    try{
      var swUrl=new URL('sw.js',SITE_ROOT).href;
      navigator.serviceWorker.register(swUrl,{scope:SITE_ROOT_PATH}).catch(function(){});
    }catch(e){}
  }

  // Bombastico: inicia o timer de 30s e tenta ler a configuracao salva.
  // init() e idempotente e e chamado de novo quando o Firebase fica pronto.
  try{ if(window.Bombastico) Bombastico.init(); }catch(e){}

  function renderInitial(){
    var parsed=parseLocation();
    _appNavDepth=0;
    // Na abertura da raiz sem query string, abre o catalogo completo. Com as
    // rotas reais, filtros salvos de uma visita anterior nao devem "vazar"
    // para a home (o que tambem trocaria o canonical da pagina).
    if(!location.search&&!rootRelativePath()&&parsed&&parsed.state&&parsed.state.view==='catalog'){
      parsed.filters=Object.assign({},EMPTY_FILTERS);
    }
    applyNavState(parsed,{scroll:false});
    if(parsed&&parsed.legacy){
      try{ history.replaceState({t:'agrovel',d:0},'',buildNavPath()); }catch(e){}
    }
    renderCartSidebar();
    renderCategoryNavs();
  }

  // 1) Shell (hero + skeleton) na hora, sem esperar IndexedDB nem Firebase.
  // Antes, o boot ficava preso no await do cache antes de pintar qualquer coisa.
  DB.setLoading(true);
  renderInitial();

  // Carga rapida nao mostra loader: a logo animada so entra se, passado o
  // atraso, a grade ainda estiver vazia e o catalogo ainda carregando.
  setTimeout(function(){
    try{
      if(State.view!=='catalog'||document.getElementById('catalog-loading-logo')) return;
      if(catalogLoaderDue()&&getFilteredProducts().length===0){
        if(document.getElementById('catalog-grid-area')) updateCatalogResults(true);
        else render();
      }
    }catch(e){}
  },CATALOG_LOADER_DELAY_MS+50);

  // 2) IndexedDB em blocos: o primeiro bloco ja repinta a grade com o cache;
  // ao terminar, a grade e atualizada com o catalogo local completo.
  var useCache=false;
  try{
    useCache=await DB._loadCache(function(){
      try{
        if(State.view==='catalog'){
          if(document.getElementById('catalog-grid-area')) updateCatalogResults(true);
          else render();
        }else if(State.view==='product'||State.view==='admin'){
          render();
        }
      }catch(e){}
    });
  }catch(e){}

  // 3) Firebase e atualizacao em background (com ou sem cache).
  try{
    ensureFirebaseApp();
    DB._setFire(firestoreWithPersistence());
    try{ if(window.Bombastico) Bombastico.init(); }catch(e){}
    if(useCache){
      // Inicia a FASE 1 (incrementa a geracao do catalogo) ANTES de marcar os
      // dados de promocao, para a FASE 3 (mais vistos + restante) rodar na
      // mesma geracao.
      refreshData(false); // atualiza em background, sem travar a navegacao
      markPromoDataReady();
    }else{
      showPromoPopup(); // tenta exibir popup ja com dados de cache/locais
      refreshData(true);
    }
  }catch(e){
    console.error('Firebase init error', e);
    DB._markLoadError('init');
    DB.setLoading(false);
    if(useCache) markPromoDataReady();
  }

  initAuth();
  DB._loadBackground().then(function(){
    renderCategoryNavs();
    // Link direto para produto que nao esta no indice leve: depois do
    // Firebase pronto, baixa o documento completo e redesenha a tela.
    if(State.view==='product'&&State.productId){
      var pid=State.productId;
      var found=DB.products().some(function(p){return p&&p.id===pid});
      if(!found&&!DB.productLoadError(pid)){
        DB._loadProduct(pid).then(function(ok){
          if(ok&&State.view==='product'&&State.productId===pid) render();
        }).catch(function(){});
      }
      return;
    }
    // Rota /categoria/slug/ aberta antes das categorias chegarem: resolve o
    // nome real e redesenha para aplicar filtro, titulo e canonical.
    if(State.view==='catalog'&&State.categorySlug&&resolveCategorySlug(State.categorySlug)){
      render();
      return;
    }
    if(State.view==='blog'||State.view==='blog-post'||State.view==='admin'||State.view==='confirmation') render();
    // Eventos (product_view) chegaram: se o catalogo esta ordenado por "mais
    // visualizados", re-renderiza para aplicar o ranking real.
    else if(State.view==='catalog'&&(DB.filters()||{}).sort==='views') notifyProductsGrew();
  }).catch(function(){});
});
