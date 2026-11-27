import BadRequestError from '@/errors/BadRequestError';

export const PADRAO_ANTIGO = 'antigo';
export const PADRAO_MERCOSUL = 'mercosul';

// Antigo: 3 letras + 4 números (ABC1234)
const REGEX_ANTIGO = /^[A-Z]{3}[0-9]{4}$/;
// Mercosul: 3 letras + 1 número + 1 letra + 2 números (ABC1C34)
const REGEX_MERCOSUL = /^[A-Z]{3}[0-9][A-Z][0-9]{2}$/;

// A conversão troca só o 5º caractere: dígito 0–9 ↔ letra A–J.
const INDICE_CONVERSAO = 4;
const CODIGO_LETRA_A = 'A'.charCodeAt(0);
const MAIOR_DIGITO = 9;

/**
 * Remove hífens e espaços (só o espaço comum, U+0020) e põe em maiúsculas
 * apenas as letras ASCII. Usar `toUpperCase()` direto aceitaria caracteres não
 * ASCII que viram ASCII (ex.: `ı` → `I`); aqui eles permanecem e falham na
 * validação. Tab, quebra de linha e outros espaços Unicode também falham.
 */
export function normalizarPlaca(placa) {
  return String(placa ?? '')
    .replace(/[ -]/g, '')
    .replace(/[a-z]/g, (letra) => letra.toUpperCase());
}

/**
 * Identifica o padrão de uma placa já normalizada.
 * Retorna `'antigo'`, `'mercosul'` ou `null` se o formato for inválido.
 */
export function identificarPadrao(placa) {
  if (REGEX_ANTIGO.test(placa)) return PADRAO_ANTIGO;
  if (REGEX_MERCOSUL.test(placa)) return PADRAO_MERCOSUL;
  return null;
}

/**
 * Converte uma placa normalizada para o outro padrão. O padrão é identificado
 * aqui mesmo, para que a conversão nunca rode sobre um formato inválido.
 * Retorna `null` quando não há equivalente (placa Mercosul com 5º caractere
 * de K a Z, já emitida no Mercosul) ou quando o formato é inválido.
 */
export function converterPlaca(placa) {
  const padrao = identificarPadrao(placa);
  const inicio = placa.slice(0, INDICE_CONVERSAO);
  const caractere = placa.charAt(INDICE_CONVERSAO);
  const fim = placa.slice(INDICE_CONVERSAO + 1);

  if (padrao === PADRAO_ANTIGO) {
    const letra = String.fromCharCode(CODIGO_LETRA_A + Number(caractere));
    return `${inicio}${letra}${fim}`;
  }

  if (padrao === PADRAO_MERCOSUL) {
    const digito = caractere.charCodeAt(0) - CODIGO_LETRA_A;
    if (digito > MAIOR_DIGITO) return null;
    return `${inicio}${digito}${fim}`;
  }

  return null;
}

/**
 * Normaliza, valida e converte a placa recebida (só formato: não consulta
 * nenhum registro de veículos).
 * Lança `BadRequestError` (400) se o formato não for antigo nem Mercosul.
 * A mensagem de erro não repete a entrada, que pode ter qualquer tamanho e
 * caracteres de controle.
 */
export function analisarPlaca(entrada) {
  const placa = normalizarPlaca(entrada);
  const padrao = identificarPadrao(placa);

  if (!padrao) {
    throw new BadRequestError({
      message:
        'Placa inválida. Use o padrão antigo (ABC1234) ou Mercosul (ABC1C34).',
    });
  }

  return {
    placa,
    padrao,
    placa_equivalente: converterPlaca(placa),
  };
}
