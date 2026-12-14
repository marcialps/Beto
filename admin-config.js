// ============================================================
// ACESSO ADMINISTRATIVO - LOGIN COM GOOGLE
// ============================================================
// O login do painel e feito pela conta Google (Firebase Authentication).
// Um e-mail so entra se estiver:
//   1) cadastrado em Firestore > agrovel_data/users (com o papel desejado), ou
//   2) nesta lista de e-mails autorizados (entra como administrador).
//
// Para liberar outra pessoa, acrescente o e-mail Google dela abaixo.
// Nao e necessario senha: a identidade e confirmada pelo proprio Google.
const GOOGLE_ALLOWED_EMAILS = [
  'beto@agrovel.com'
];
