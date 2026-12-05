import test from 'node:test';
import assert from 'node:assert/strict';
import { isAdmModeUser, isInfiniteMoneyUser, storage } from './storageService';
import type { User } from '../types';

const BASE_STATS: User['stats'] = {
  maiorPontuacao: 0,
  motoqueirosMordidos: 0,
  chinelosDesviados: 0,
  distanciaKm: 0,
  conquistasDesbloqueadas: 0,
  totalConquistas: 10,
  statusQuebrada: 'Filhote de Calçada',
};

test('ADM mode and infinite coins are strictly blocked for guests and regular players', () => {
  assert.equal(isAdmModeUser(null), false);
  assert.equal(isAdmModeUser(undefined), false);
  assert.equal(isInfiniteMoneyUser(null), false);
  assert.equal(isInfiniteMoneyUser(undefined), false);

  const spoofedPlayer: User = {
    id: 'usr-player-99',
    nickname: 'kelvin-googe-lex',
    email: 'valdir@example.com',
    role: 'player',
    ossoCoins: 500,
    skinEquipadaId: 'skin-tradicional',
    status: 'Ativo',
    criadoEm: '2026-10-01T00:00:00Z',
    ultimoAcesso: '2026-10-01T00:00:00Z',
    stats: BASE_STATS,
    inventarioSkinIds: ['skin-tradicional'],
  };

  assert.equal(isAdmModeUser(spoofedPlayer), false);
  assert.equal(isInfiniteMoneyUser(spoofedPlayer), false);
});

test('ADM mode allows authenticated admin/root accounts and never auto-authenticates as ADM guest', () => {
  const adminUser: User = {
    id: 'usr-valdir-01',
    nickname: 'Valdir ADM',
    email: 'valdir@caramelorun.com',
    role: 'admin',
    ossoCoins: 999999999,
    hasInfiniteCoins: true,
    skinEquipadaId: 'skin-tradicional',
    status: 'Ativo',
    criadoEm: '2026-10-01T00:00:00Z',
    ultimoAcesso: '2026-10-01T00:00:00Z',
    stats: BASE_STATS,
    inventarioSkinIds: ['skin-tradicional'],
  };

  const rootUser: User = {
    ...adminUser,
    id: 'usr-custom-root',
    role: 'root',
  };

  assert.equal(isAdmModeUser(adminUser), true);
  assert.equal(isInfiniteMoneyUser(adminUser), true);
  assert.equal(isAdmModeUser(rootUser), true);
  assert.equal(storage.getCurrentUser(), null);
});
