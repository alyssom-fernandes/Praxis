// No lugar do re2js (147 KiB) dentro do pacote do SDK (scripts/gerar-sdk.mjs):
// o Firestore só o usa nas funções regex_match e regex_contains dos pipelines,
// que o app não usa. Se um dia usar, o erro diz o porquê
export const RE2JS = {
  compile() { throw new Error('re2js fora do pacote do SDK: o app não usa expressões regulares do Firestore (scripts/sdk/re2js-vazio.mjs)') },
}
