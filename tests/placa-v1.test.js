import axios from 'axios';
import { describe, expect, test } from 'vitest';

import { testCorsForRoute } from './helpers/cors';

// A URL é montada dentro de cada teste porque `global.SERVER_URL` só é
// definido no `beforeAll` de `tests/helpers/server/setup.js`.
const urlDaPlaca = (placa) => `${global.SERVER_URL}/api/placa/v1/${placa}`;

const MENSAGEM_DE_ERRO =
  'Placa inválida. Use o padrão antigo (ABC1234) ou Mercosul (ABC1C34).';

describe('api/placa/v1 (E2E)', () => {
  describe('GET /api/placa/v1/:placa com placa válida', () => {
    test.each([
      {
        descricao: 'placa antiga',
        entrada: 'ABC1234',
        esperado: {
          placa: 'ABC1234',
          padrao: 'antigo',
          placa_equivalente: 'ABC1C34',
        },
      },
      {
        descricao: 'placa antiga com hífen e minúsculas',
        entrada: 'abc-1234',
        esperado: {
          placa: 'ABC1234',
          padrao: 'antigo',
          placa_equivalente: 'ABC1C34',
        },
      },
      {
        descricao: 'placa antiga com espaço',
        entrada: 'ABC%201234',
        esperado: {
          placa: 'ABC1234',
          padrao: 'antigo',
          placa_equivalente: 'ABC1C34',
        },
      },
      {
        descricao: 'placa Mercosul',
        entrada: 'ABC1C34',
        esperado: {
          placa: 'ABC1C34',
          padrao: 'mercosul',
          placa_equivalente: 'ABC1234',
        },
      },
      {
        descricao: 'placa Mercosul em minúsculas',
        entrada: 'abc1c34',
        esperado: {
          placa: 'ABC1C34',
          padrao: 'mercosul',
          placa_equivalente: 'ABC1234',
        },
      },
      {
        descricao:
          'placa Mercosul com 5º caractere de K a Z não tem equivalente',
        entrada: 'ABC1K34',
        esperado: {
          placa: 'ABC1K34',
          padrao: 'mercosul',
          placa_equivalente: null,
        },
      },
      {
        descricao: 'limite antigo → Mercosul: 0 vira A',
        entrada: 'ABC1034',
        esperado: {
          placa: 'ABC1034',
          padrao: 'antigo',
          placa_equivalente: 'ABC1A34',
        },
      },
      {
        descricao: 'limite Mercosul → antigo: A vira 0',
        entrada: 'ABC1A34',
        esperado: {
          placa: 'ABC1A34',
          padrao: 'mercosul',
          placa_equivalente: 'ABC1034',
        },
      },
      {
        descricao: 'limite antigo → Mercosul: 9 vira J',
        entrada: 'ABC1934',
        esperado: {
          placa: 'ABC1934',
          padrao: 'antigo',
          placa_equivalente: 'ABC1J34',
        },
      },
      {
        descricao: 'limite Mercosul → antigo: J vira 9',
        entrada: 'ABC1J34',
        esperado: {
          placa: 'ABC1J34',
          padrao: 'mercosul',
          placa_equivalente: 'ABC1934',
        },
      },
    ])(
      'retorna 200 para $descricao ($entrada)',
      async ({ entrada, esperado }) => {
        const { status, data } = await axios.get(urlDaPlaca(entrada));

        expect(status).toBe(200);
        expect(data).toEqual(esperado);
      }
    );
  });

  describe('GET /api/placa/v1/:placa com placa inválida', () => {
    test('retorna 400 com o corpo de erro completo para AB12345', async () => {
      const requisicao = axios.get(urlDaPlaca('AB12345'));

      await expect(requisicao).rejects.toMatchObject({
        response: { status: 400 },
      });
      // `toHaveProperty` com valor compara por igualdade (como `toEqual`),
      // então falha se o corpo tiver campos a mais ou a menos.
      await expect(requisicao).rejects.toHaveProperty('response.data', {
        message: MENSAGEM_DE_ERRO,
        type: 'bad_request',
        name: 'BadRequestError',
      });
    });

    test.each([
      { descricao: 'placa vazia', entrada: '%20' },
      { descricao: 'placa curta demais', entrada: 'ABC123' },
      { descricao: 'placa longa demais', entrada: 'ABC12345' },
      { descricao: 'placa com @', entrada: 'ABC%401234' },
      { descricao: 'placa com ponto', entrada: 'ABC.1234' },
      { descricao: 'número na posição de letra', entrada: '1BC1234' },
      { descricao: 'letra na posição de número', entrada: 'ABCD234' },
      // Os 3 casos abaixo derrubam regex sem as âncoras ^ e $.
      {
        descricao: 'Mercosul com caractere a mais no fim',
        entrada: 'ABC1C345',
      },
      {
        descricao: 'antiga com caractere a mais no início',
        entrada: 'XABC1234',
      },
      {
        descricao: 'Mercosul com caractere a mais no início',
        entrada: 'XABC1C34',
      },
      // `ı` (i sem ponto) vira `I` com toUpperCase(); deve ser rejeitado.
      { descricao: 'letra não ASCII (ı)', entrada: 'ab%C4%B11234' },
      // Só o espaço comum é removido; tab e NBSP não.
      { descricao: 'tab no lugar do espaço', entrada: 'ABC%091234' },
      { descricao: 'espaço não separável (NBSP)', entrada: 'ABC%C2%A01234' },
    ])('retorna 400 para $descricao ($entrada)', async ({ entrada }) => {
      await expect(axios.get(urlDaPlaca(entrada))).rejects.toMatchObject({
        response: {
          status: 400,
          data: {
            name: 'BadRequestError',
            type: 'bad_request',
            message: MENSAGEM_DE_ERRO,
          },
        },
      });
    });
  });

  testCorsForRoute('/api/placa/v1/ABC1234');
});
