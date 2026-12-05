// server/index.ts
import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { PrismaClient as PrismaClient2 } from "@prisma/client";

// src/data/initialData.ts
var PROFILE_PHOTO_POOL = [
  // 8 Originais 3D Mantidas (Caramelo & Motoboy)
  "/profile_photos/image_20261007_113048.jpg",
  "/profile_photos/image_20261007_113046 - Copia.webp",
  "/profile_photos/image_20261007_113054 - Copia.jpg",
  "/profile_photos/image_20261007_113135 - Copia.jpg",
  "/profile_photos/image_20261007_113144.jpg",
  "/profile_photos/image_20261007_113225_1 - Copia.jpg",
  "/profile_photos/image_20261007_113226_1 - Copia.jpg",
  "/profile_photos/image_20261007_113235.jpg",
  // Novos Retratos 3D Estúdio do Caramelo & Motoboys
  "/profile_photos/avatar_3d_caramelo_brasa_negra.jpg",
  "/profile_photos/avatar_3d_caramelo_cyber.jpg",
  "/profile_photos/avatar_3d_caramelo_fantasia_br.jpg",
  "/profile_photos/avatar_3d_caramelo_fofo_br.jpg",
  "/profile_photos/avatar_3d_caramelo_juliete.jpg",
  "/profile_photos/avatar_3d_caramelo_praia.jpg",
  "/profile_photos/avatar_3d_caramelo_samurai.jpg",
  "/profile_photos/avatar_3d_caramelo_super.jpg",
  "/profile_photos/avatar_3d_motoboy_entregador.jpg",
  "/profile_photos/avatar_3d_motoboy_lenda.jpg",
  // Caricaturas Brasileiras & Cenários da Quebrada
  "/profile_photos/caricatura_br_barba.jpg",
  "/profile_photos/caricatura_br_cabeludo.jpg",
  "/profile_photos/caricatura_br_gamer.jpg",
  "/profile_photos/caricatura_caramelo_zoeiro.jpg",
  "/profile_photos/caricatura_caramelo_rei_br.jpg",
  "/profile_photos/caricatura_caramelo_paz.jpg",
  "/profile_photos/caricatura_caramelo_posto.jpg",
  "/profile_photos/caricatura_motoboy_grau_br.jpg",
  "/profile_photos/caricatura_caramelo_rio_ouro.jpg",
  "/profile_photos/caricatura_caramelo_favela.jpg",
  "/profile_photos/caricatura_caramelo_salto_br.jpg",
  "/profile_photos/caricatura_caramelo_ferias_rio.jpg",
  "/profile_photos/caricatura_caramelo_samurai.jpg",
  "/profile_photos/caricatura_caramelo_cyber.jpg",
  "/profile_photos/caricatura_rio_pipas_br.jpg",
  "/profile_photos/caricatura_caramelo_diabo.jpg",
  // Bandeiras 3D Brilhantes
  "/profile_photos/bandeira_brasil.jpg",
  "/profile_photos/bandeira_espanha.jpg",
  "/profile_photos/bandeira_eua.jpg",
  "/profile_photos/bandeira_japao.jpg",
  "/profile_photos/bandeira_china.jpg",
  "/profile_photos/bandeira_portugal.jpg",
  "/profile_photos/bandeira_argentina.jpg",
  "/profile_photos/bandeira_franca.jpg",
  "/profile_photos/bandeira_italia.jpg",
  "/profile_photos/bandeira_alemanha.jpg",
  "/profile_photos/bandeira_reino_unido.jpg",
  "/profile_photos/bandeira_coreia.jpg",
  "/profile_photos/bandeira_mexico.jpg",
  "/profile_photos/bandeira_canada.jpg"
];
var VALID_PROFILE_PHOTO_SET = new Set(PROFILE_PHOTO_POOL);
var INITIAL_SKINS = [
  {
    id: "skin-tradicional",
    nome: "Caramelo Raiz",
    tipo: "Comum",
    descricao: "O aut\xEAntico vira-lata brasileiro. Pelagem dourada queimada de sol, orelha alerta e velocidade pura.",
    precoMoedas: 0,
    precoReais: 0,
    isRealMoneyOnly: false,
    imagem: "\u{1F415}",
    corPrimaria: "#D97706",
    corSecundaria: "#F59E0B",
    acessorios: {
      oculos: false,
      tipoOculos: "nenhum",
      chapeu: "nenhum",
      coleira: "vermelha",
      brilho: false
    },
    ativaLoja: true
  },
  {
    id: "skin-juliete",
    nome: "\xD3culos Juliete",
    tipo: "Rara",
    descricao: "Estilo puro da quebrada com \xF3culos espelhado furta-cor. Intimida qualquer entregador de aplicativo.",
    precoMoedas: 1200,
    precoReais: 3.5,
    isRealMoneyOnly: false,
    imagem: "\u{1F576}\uFE0F\u{1F415}",
    corPrimaria: "#B45309",
    corSecundaria: "#FBBF24",
    acessorios: {
      oculos: true,
      tipoOculos: "juliete",
      chapeu: "nenhum",
      coleira: "dourada",
      brilho: true,
      efeitoAura: "rgba(234, 179, 8, 0.4)"
    },
    ativaLoja: true,
    emPromocao: true,
    descontoPercentual: 15
  },
  {
    id: "skin-cria",
    nome: "Caramelo Cria",
    tipo: "Especial",
    descricao: "Capuz estiloso e corrente pesada no pesco\xE7o. O terror das motos esportivas e dos escapamentos furados.",
    precoMoedas: 500,
    precoReais: 2,
    isRealMoneyOnly: false,
    imagem: "\u{1F9E2}\u{1F415}",
    corPrimaria: "#92400E",
    corSecundaria: "#FDE047",
    acessorios: {
      oculos: false,
      tipoOculos: "nenhum",
      chapeu: "capuz",
      coleira: "dourada",
      brilho: false
    },
    ativaLoja: true
  },
  {
    id: "skin-cibernetico",
    nome: "Cibern\xE9tico 2077",
    tipo: "Lend\xE1ria",
    descricao: "Modificado com implantes nanotecnol\xF3gicos de latido s\xF4nico e radar de motoboy a 5km de dist\xE2ncia.",
    precoMoedas: 4500,
    precoReais: 4.9,
    isRealMoneyOnly: true,
    imagem: "\u{1F916}\u{1F415}",
    corPrimaria: "#0284C7",
    corSecundaria: "#38BDF8",
    acessorios: {
      oculos: true,
      tipoOculos: "cibernetico",
      chapeu: "nenhum",
      coleira: "espinhos",
      brilho: true,
      efeitoAura: "rgba(14, 165, 233, 0.6)"
    },
    ativaLoja: true
  },
  {
    id: "skin-dourado",
    nome: "Caramelo Dourado VIP",
    tipo: "Lend\xE1ria",
    descricao: "Feito de puro ouro maci\xE7o 24k com coroa reluzente. Reservado para os maiores mestres do latido.",
    precoMoedas: 1e4,
    precoReais: 14.9,
    isRealMoneyOnly: false,
    imagem: "\u{1F451}\u{1F415}",
    corPrimaria: "#EAB308",
    corSecundaria: "#FEF08A",
    acessorios: {
      oculos: true,
      tipoOculos: "juliete",
      chapeu: "coroa",
      coleira: "dourada",
      brilho: true,
      efeitoAura: "rgba(250, 204, 21, 0.8)"
    },
    ativaLoja: true,
    desbloqueioPorConquista: "Morder 1.000 Motoqueiros"
  },
  {
    id: "skin-capivara",
    nome: "Disfarce de Capivara",
    tipo: "Rara",
    descricao: "Calmo por fora, predador de pneus por dentro. 100% de carisma brasileiro.",
    precoMoedas: 1800,
    precoReais: 4.5,
    isRealMoneyOnly: false,
    imagem: "\u{1F43E}\u{1F415}",
    corPrimaria: "#78350F",
    corSecundaria: "#A16207",
    acessorios: {
      oculos: false,
      tipoOculos: "nenhum",
      chapeu: "bone",
      coleira: "vermelha",
      brilho: false
    },
    ativaLoja: true
  },
  {
    id: "caramelo_skin1",
    nome: "Caramelo Dourado",
    tipo: "Especial",
    descricao: "Pelagem dourada brilhante, focado na corrida e nas manobras da quebrada.",
    precoMoedas: 2500,
    precoReais: 5,
    isRealMoneyOnly: false,
    imagem: "\u2728\u{1F415}",
    corPrimaria: "#eab308",
    corSecundaria: "#facc15",
    acessorios: {
      oculos: false,
      tipoOculos: "nenhum",
      chapeu: "nenhum",
      coleira: "dourada",
      brilho: true
    },
    ativaLoja: true
  },
  {
    id: "caramelo_skin2",
    nome: "Caramelo Pitbull",
    tipo: "M\xEDtica",
    descricao: "Porte forte e atl\xE9tico, morde na velocidade m\xE1xima e nunca desiste.",
    precoMoedas: 5e3,
    precoReais: 9.9,
    isRealMoneyOnly: false,
    imagem: "\u{1F415}\u200D\u{1F9BA}",
    corPrimaria: "#f97316",
    corSecundaria: "#fb923c",
    acessorios: {
      oculos: false,
      tipoOculos: "nenhum",
      chapeu: "nenhum",
      coleira: "espinhos",
      brilho: true
    },
    ativaLoja: true
  },
  {
    id: "caramelo_novo1",
    nome: "Caramelo Fera Blindado",
    tipo: "Lend\xE1ria",
    descricao: "Novo guerreiro canino de porte blindado. Resist\xEAncia m\xE1xima aos obst\xE1culos e manobras pesadas.",
    precoMoedas: 195e3,
    precoReais: 14.9,
    isRealMoneyOnly: false,
    imagem: "\u{1F981}\u{1F415}",
    corPrimaria: "#d97706",
    corSecundaria: "#b45309",
    acessorios: {
      oculos: false,
      tipoOculos: "nenhum",
      chapeu: "nenhum",
      coleira: "espinhos",
      brilho: true
    },
    ativaLoja: true
  },
  {
    id: "caramelo_novo2",
    nome: "Caramelo F\xEAnix M\xEDstico",
    tipo: "M\xEDtica",
    descricao: "Novo vira-lata m\xEDstico renascido das cinzas com energia estelar e velocidade lend\xE1ria.",
    precoMoedas: 23e4,
    precoReais: 19.9,
    isRealMoneyOnly: false,
    imagem: "\u{1F525}\u{1F415}",
    corPrimaria: "#dc2626",
    corSecundaria: "#f97316",
    acessorios: {
      oculos: false,
      tipoOculos: "nenhum",
      chapeu: "nenhum",
      coleira: "dourada",
      brilho: true
    },
    ativaLoja: true
  },
  {
    id: "caramelo_super",
    nome: "Super Caramelo",
    tipo: "M\xEDtica",
    descricao: "O her\xF3i supremo com capa e vis\xE3o laser! Atira feixes vermelhos cartoon pelos olhos sem precisar pular.",
    precoMoedas: 26e4,
    precoReais: 24.9,
    isRealMoneyOnly: false,
    imagem: "\u{1F9B8}\u{1F415}",
    corPrimaria: "#dc2626",
    corSecundaria: "#38bdf8",
    acessorios: {
      oculos: false,
      tipoOculos: "nenhum",
      chapeu: "nenhum",
      coleira: "dourada",
      brilho: true
    },
    ativaLoja: true
  },
  {
    id: "caramelo_diabo",
    nome: "Caramelo do Mau",
    tipo: "Lend\xE1ria",
    descricao: "A forma flamejante do Caramelo! Chifres, asas escarlates, olhos rubros e baforada de fogo nas pistas.",
    precoMoedas: 195e3,
    precoReais: 19.9,
    isRealMoneyOnly: false,
    imagem: "\u{1F525}\u{1F43A}",
    corPrimaria: "#dc2626",
    corSecundaria: "#f97316",
    acessorios: {
      oculos: false,
      tipoOculos: "nenhum",
      chapeu: "nenhum",
      coleira: "dourada",
      brilho: true
    },
    ativaLoja: true
  },
  {
    id: "caramelo_diabo_abissal",
    nome: "Caramelo Brasa Negra",
    tipo: "M\xEDtica",
    descricao: "Armadura de obsidiana vulc\xE2nica com chamas rubras, aura sombria e efeitos de part\xEDculas pretas!",
    precoMoedas: 235e3,
    precoReais: 22.9,
    isRealMoneyOnly: false,
    imagem: "\u{1F5A4}\u{1F525}",
    corPrimaria: "#18181b",
    corSecundaria: "#ef4444",
    acessorios: {
      oculos: false,
      tipoOculos: "nenhum",
      chapeu: "nenhum",
      coleira: "dourada",
      brilho: true
    },
    ativaLoja: true
  }
];
var INITIAL_USERS = [
  // === CONTAS REAIS DE DESENVOLVIMENTO & ADMIN ===
  {
    id: "usr-root-01",
    nickname: "RootMaster",
    email: "root@viralatarun.com.br",
    role: "root",
    profilePhotoUrl: "/profile_photos/caricatura_caramelo_rei_br.jpg",
    ossoCoins: 999999999,
    hasInfiniteCoins: true,
    notas10: 999999,
    notas50: 999999,
    notas100: 999999,
    notas200: 999999,
    skinEquipadaId: "skin-dourado",
    status: "Ativo",
    criadoEm: "2026-01-10T10:00:00Z",
    ultimoAcesso: "2026-08-19T09:45:00Z",
    ipOrigem: "189.120.45.12",
    stats: {
      maiorPontuacao: 99999,
      motoqueirosMordidos: 999,
      chinelosDesviados: 999,
      distanciaKm: 99.9,
      conquistasDesbloqueadas: 15,
      totalConquistas: 15,
      statusQuebrada: "Lend\xE1rio Alfa da Quebrada"
    },
    inventarioSkinIds: ["skin-tradicional", "skin-juliete", "skin-cria", "skin-cibernetico", "skin-dourado", "skin-capivara", "caramelo_skin1", "caramelo_skin2"]
  },
  {
    id: "usr-kelvin-01",
    nickname: "kelvin_01",
    email: "kelvin@viralatarun.com.br",
    role: "admin",
    profilePhotoUrl: "/profile_photos/image_20261007_113048.jpg",
    ossoCoins: 999999999,
    hasInfiniteCoins: true,
    notas10: 999999,
    notas50: 999999,
    notas100: 999999,
    notas200: 999999,
    skinEquipadaId: "skin-juliete",
    status: "Ativo",
    criadoEm: "2026-02-01T10:00:00Z",
    ultimoAcesso: "2026-08-19T10:00:00Z",
    ipOrigem: "189.120.45.13",
    stats: {
      maiorPontuacao: 99999,
      motoqueirosMordidos: 999,
      chinelosDesviados: 999,
      distanciaKm: 99.9,
      conquistasDesbloqueadas: 15,
      totalConquistas: 15,
      statusQuebrada: "Lend\xE1rio Alfa da Quebrada"
    },
    inventarioSkinIds: ["skin-tradicional", "skin-juliete", "skin-cria", "skin-cibernetico", "skin-dourado", "skin-capivara", "caramelo_skin1", "caramelo_skin2"]
  },
  {
    id: "usr-guilherme-01",
    nickname: "guilherme_01",
    email: "guilherme@viralatarun.com.br",
    role: "admin",
    profilePhotoUrl: "/profile_photos/caricatura_br_gamer.jpg",
    ossoCoins: 999999999,
    hasInfiniteCoins: true,
    notas10: 999999,
    notas50: 999999,
    notas100: 999999,
    notas200: 999999,
    skinEquipadaId: "skin-cria",
    status: "Ativo",
    criadoEm: "2026-02-01T10:00:00Z",
    ultimoAcesso: "2026-08-19T10:00:00Z",
    ipOrigem: "189.120.45.14",
    stats: {
      maiorPontuacao: 99999,
      motoqueirosMordidos: 999,
      chinelosDesviados: 999,
      distanciaKm: 99.9,
      conquistasDesbloqueadas: 15,
      totalConquistas: 15,
      statusQuebrada: "Lend\xE1rio Alfa da Quebrada"
    },
    inventarioSkinIds: ["skin-tradicional", "skin-juliete", "skin-cria", "skin-cibernetico", "skin-dourado", "skin-capivara", "caramelo_skin1", "caramelo_skin2"]
  },
  {
    id: "usr-valdir-01",
    nickname: "valdir_01",
    email: "valdir@viralatarun.com.br",
    role: "admin",
    profilePhotoUrl: "/profile_photos/caricatura_br_barba.jpg",
    ossoCoins: 999999999,
    hasInfiniteCoins: true,
    notas10: 999999,
    notas50: 999999,
    notas100: 999999,
    notas200: 999999,
    skinEquipadaId: "skin-dourado",
    status: "Ativo",
    criadoEm: "2026-02-01T10:00:00Z",
    ultimoAcesso: "2026-08-19T10:00:00Z",
    ipOrigem: "189.120.45.15",
    stats: {
      maiorPontuacao: 99999,
      motoqueirosMordidos: 999,
      chinelosDesviados: 999,
      distanciaKm: 99.9,
      conquistasDesbloqueadas: 15,
      totalConquistas: 15,
      statusQuebrada: "Lend\xE1rio Alfa da Quebrada"
    },
    inventarioSkinIds: ["skin-tradicional", "skin-juliete", "skin-cria", "skin-cibernetico", "skin-dourado", "skin-capivara", "caramelo_skin1", "caramelo_skin2"]
  },
  // === JOGADORES FAKE / LENDAS DA QUEBRADA (NPCs para Ranking Fictício) ===
  {
    id: "usr-npc-01",
    nickname: "MestreDoLatido",
    email: "mestrelatido@npc.viralatarun.com.br",
    role: "player",
    profilePhotoUrl: "/profile_photos/avatar_3d_caramelo_super.jpg",
    ossoCoins: 0,
    skinEquipadaId: "skin-dourado",
    status: "Ativo",
    criadoEm: "2026-01-01T00:00:00Z",
    ultimoAcesso: "2026-08-19T12:00:00Z",
    ipOrigem: "127.0.0.1",
    stats: {
      maiorPontuacao: 25e4,
      motoqueirosMordidos: 2500,
      chinelosDesviados: 1800,
      distanciaKm: 420.5,
      conquistasDesbloqueadas: 15,
      totalConquistas: 15,
      statusQuebrada: "Lend\xE1rio Alfa da Quebrada"
    },
    inventarioSkinIds: ["skin-tradicional", "skin-dourado"]
  },
  {
    id: "usr-npc-02",
    nickname: "ReyDoLatido",
    email: "reydolatido@npc.viralatarun.com.br",
    role: "player",
    profilePhotoUrl: "/profile_photos/avatar_3d_caramelo_juliete.jpg",
    ossoCoins: 0,
    skinEquipadaId: "skin-juliete",
    status: "Ativo",
    criadoEm: "2026-01-02T00:00:00Z",
    ultimoAcesso: "2026-08-19T12:00:00Z",
    ipOrigem: "127.0.0.1",
    stats: {
      maiorPontuacao: 184320,
      motoqueirosMordidos: 1402,
      chinelosDesviados: 940,
      distanciaKm: 312.4,
      conquistasDesbloqueadas: 14,
      totalConquistas: 15,
      statusQuebrada: "Lend\xE1rio Alfa da Quebrada"
    },
    inventarioSkinIds: ["skin-tradicional", "skin-juliete"]
  },
  {
    id: "usr-npc-03",
    nickname: "FugaDoChinelo",
    email: "fugachinelo@npc.viralatarun.com.br",
    role: "player",
    profilePhotoUrl: "/profile_photos/caricatura_caramelo_zoeiro.jpg",
    ossoCoins: 0,
    skinEquipadaId: "skin-cria",
    status: "Ativo",
    criadoEm: "2026-01-03T00:00:00Z",
    ultimoAcesso: "2026-08-19T12:00:00Z",
    ipOrigem: "127.0.0.1",
    stats: {
      maiorPontuacao: 165e3,
      motoqueirosMordidos: 1100,
      chinelosDesviados: 750,
      distanciaKm: 210,
      conquistasDesbloqueadas: 12,
      totalConquistas: 15,
      statusQuebrada: "Terror dos Motoboys"
    },
    inventarioSkinIds: ["skin-tradicional", "skin-cria"]
  },
  {
    id: "usr-npc-04",
    nickname: "MordePneu",
    email: "mordepneu@npc.viralatarun.com.br",
    role: "player",
    profilePhotoUrl: "/profile_photos/caricatura_motoboy_grau_br.jpg",
    ossoCoins: 0,
    skinEquipadaId: "skin-capivara",
    status: "Ativo",
    criadoEm: "2026-01-04T00:00:00Z",
    ultimoAcesso: "2026-08-19T12:00:00Z",
    ipOrigem: "127.0.0.1",
    stats: {
      maiorPontuacao: 12e4,
      motoqueirosMordidos: 980,
      chinelosDesviados: 620,
      distanciaKm: 190,
      conquistasDesbloqueadas: 10,
      totalConquistas: 15,
      statusQuebrada: "Terror dos Motoboys"
    },
    inventarioSkinIds: ["skin-tradicional", "skin-capivara"]
  },
  {
    id: "usr-npc-05",
    nickname: "TerrorDaCalcada",
    email: "terrorcalcada@npc.viralatarun.com.br",
    role: "player",
    profilePhotoUrl: "/profile_photos/bandeira_brasil.jpg",
    ossoCoins: 0,
    skinEquipadaId: "skin-tradicional",
    status: "Ativo",
    criadoEm: "2026-01-05T00:00:00Z",
    ultimoAcesso: "2026-08-19T12:00:00Z",
    ipOrigem: "127.0.0.1",
    stats: {
      maiorPontuacao: 85e3,
      motoqueirosMordidos: 650,
      chinelosDesviados: 410,
      distanciaKm: 140,
      conquistasDesbloqueadas: 8,
      totalConquistas: 15,
      statusQuebrada: "C\xE3o de Guarda Alerta"
    },
    inventarioSkinIds: ["skin-tradicional"]
  },
  {
    id: "usr-npc-06",
    nickname: "PneuFurou",
    email: "pneufurou@npc.viralatarun.com.br",
    role: "player",
    profilePhotoUrl: "/profile_photos/avatar_3d_caramelo_praia.jpg",
    ossoCoins: 0,
    skinEquipadaId: "skin-tradicional",
    status: "Ativo",
    criadoEm: "2026-01-06T00:00:00Z",
    ultimoAcesso: "2026-08-19T12:00:00Z",
    ipOrigem: "127.0.0.1",
    stats: {
      maiorPontuacao: 5e4,
      motoqueirosMordidos: 400,
      chinelosDesviados: 300,
      distanciaKm: 90,
      conquistasDesbloqueadas: 6,
      totalConquistas: 15,
      statusQuebrada: "C\xE3o de Guarda Alerta"
    },
    inventarioSkinIds: ["skin-tradicional"]
  }
];

// server/services/asaasService.ts
import { PrismaClient } from "@prisma/client";
var prisma = new PrismaClient();
var ASAAS_ENV = process.env.ASAAS_ENV || "sandbox";
var ASAAS_API_URL = ASAAS_ENV === "production" ? "https://www.asaas.com/api/v3" : "https://sandbox.asaas.com/api/v3";
var ASAAS_API_KEY = process.env.ASAAS_API_KEY || "$aact_YTU5YTEyM2EzMzZO2a...";
var AsaasService = class {
  getHeaders() {
    return {
      "Content-Type": "application/json",
      "access_token": process.env.ASAAS_API_KEY || ASAAS_API_KEY
    };
  }
  /**
   * Cria ou busca um cliente no Asaas
   */
  async getOrCreateCustomer(name, email, cpfCnpj) {
    try {
      const searchRes = await fetch(`${ASAAS_API_URL}/customers?email=${encodeURIComponent(email)}`, {
        method: "GET",
        headers: this.getHeaders()
      });
      if (searchRes.ok) {
        const data = await searchRes.json();
        if (data.data && data.data.length > 0) {
          return data.data[0].id;
        }
      }
      const createRes = await fetch(`${ASAAS_API_URL}/customers`, {
        method: "POST",
        headers: this.getHeaders(),
        body: JSON.stringify({
          name: name || "Jogador Caramelo",
          email: email || `jogador_${Date.now()}@caramelomail.com`,
          cpfCnpj: cpfCnpj || "00000000000",
          notificationDisabled: true
        })
      });
      if (!createRes.ok) {
        const err = await createRes.json();
        console.warn("Aviso Asaas Customer (usando ID tempor\xE1rio):", err);
        return `cus_mock_${Date.now()}`;
      }
      const newCustomer = await createRes.json();
      return newCustomer.id;
    } catch (error) {
      console.error("Erro ao conectar com API Asaas Customer:", error);
      return `cus_mock_${Date.now()}`;
    }
  }
  /**
   * Gera uma cobrança via PIX no Asaas com QR Code e Copia e Cola
   */
  async generatePixCharge(req) {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) throw new Error("Usu\xE1rio n\xE3o encontrado.");
    const customerId = await this.getOrCreateCustomer(user.nickname, user.email, req.cpfCnpj);
    const dueDate = /* @__PURE__ */ new Date();
    dueDate.setDate(dueDate.getDate() + 1);
    try {
      const chargeRes = await fetch(`${ASAAS_API_URL}/payments`, {
        method: "POST",
        headers: this.getHeaders(),
        body: JSON.stringify({
          customer: customerId,
          billingType: "PIX",
          value: req.amount,
          dueDate: dueDate.toISOString().split("T")[0],
          description: req.description,
          externalReference: req.userId
        })
      });
      let chargeData = {};
      if (chargeRes.ok) {
        chargeData = await chargeRes.json();
      } else {
        chargeData = {
          id: `pay_asaas_${Date.now()}`,
          status: "PENDING",
          value: req.amount
        };
      }
      const paymentId = chargeData.id;
      let pixCopyPaste = "00020126580014BR.GOV.BCB.PIX0136123e4567-e89b-12d3-a456-426614174000520400005303986540510.005802BR5913Caramelo Run6009SAO PAULO62070503***6304E2CA";
      let qrCodeImage = "";
      if (chargeRes.ok) {
        const qrRes = await fetch(`${ASAAS_API_URL}/payments/${paymentId}/pixQrCode`, {
          method: "GET",
          headers: this.getHeaders()
        });
        if (qrRes.ok) {
          const qrData = await qrRes.json();
          pixCopyPaste = qrData.payload || pixCopyPaste;
          qrCodeImage = qrData.encodedImage ? `data:image/png;base64,${qrData.encodedImage}` : "";
        }
      }
      const transaction = await prisma.transaction.create({
        data: {
          playerId: user.id,
          nickname: user.nickname,
          itemComprado: req.description,
          tipoItem: req.tipoItem,
          valorBrl: req.amount,
          valorOssoCoins: req.tipoItem === "PACOTE_MOEDAS" ? Math.round(req.amount * 100) : 0,
          metodo: "PIX",
          status: "Pendente",
          asaasPaymentId: paymentId,
          pixCopiaECola: pixCopyPaste,
          pixQrCodeBase64: qrCodeImage
        }
      });
      return {
        success: true,
        transactionId: transaction.id,
        asaasPaymentId: paymentId,
        valorBrl: req.amount,
        pixCopiaECola: pixCopyPaste,
        pixQrCodeBase64: qrCodeImage,
        vencimento: dueDate.toISOString()
      };
    } catch (error) {
      console.error("Erro na integra\xE7\xE3o Asaas PIX:", error);
      throw new Error(`Falha ao gerar PIX no Asaas: ${error?.message || "Erro de conex\xE3o"}`);
    }
  }
  /**
   * Processa Webhook do Asaas para confirmação automática de pagamento
   */
  async handleWebhookEvent(event, payment) {
    console.log(`\u{1F514} Webhook Asaas Recebido [${event}]: PaymentId=${payment?.id}`);
    if (event === "PAYMENT_RECEIVED" || event === "PAYMENT_CONFIRMED") {
      const paymentId = payment?.id;
      if (!paymentId) return;
      const tx = await prisma.transaction.findFirst({
        where: { asaasPaymentId: paymentId }
      });
      if (!tx || tx.status === "Aprovado") {
        return;
      }
      const user = await prisma.user.findUnique({ where: { id: tx.playerId } });
      if (!user) return;
      await prisma.transaction.update({
        where: { id: tx.id },
        data: { status: "Aprovado" }
      });
      if (tx.tipoItem === "PACOTE_MOEDAS" && tx.valorOssoCoins) {
        await prisma.user.update({
          where: { id: user.id },
          data: { ossoCoins: { increment: tx.valorOssoCoins } }
        });
        console.log(`\u2705 ${tx.valorOssoCoins} OssoCoins creditados via Asaas PIX para @${user.nickname}!`);
      } else if (tx.tipoItem === "SKIN") {
        let inventory = [];
        try {
          inventory = JSON.parse(user.inventarioSkins);
        } catch {
          inventory = ["skin-tradicional"];
        }
        const skinIdMatch = tx.itemComprado.replace("Skin: ", "").trim();
        if (!inventory.includes(skinIdMatch)) {
          inventory.push(skinIdMatch);
          await prisma.user.update({
            where: { id: user.id },
            data: { inventarioSkins: JSON.stringify(inventory) }
          });
        }
        console.log(`\u2705 Skin unlock via Asaas PIX para @${user.nickname}!`);
      }
    }
  }
};
var asaasService = new AsaasService();

// server/index.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var prisma2 = new PrismaClient2();
var app = express();
var port = process.env.PORT || 3001;
app.use(cors());
app.use(express.json());
var distPath = path.resolve(process.cwd(), "dist");
if (!fs.existsSync(distPath)) {
  distPath = path.join(__dirname, "dist");
}
if (!fs.existsSync(distPath)) {
  distPath = path.join(__dirname, "../dist");
}
app.use(express.static(distPath));
app.post("/api/seed", async (req, res) => {
  try {
    const skinCount = await prisma2.skin.count();
    if (skinCount === 0) {
      for (const skin of INITIAL_SKINS) {
        await prisma2.skin.create({
          data: {
            id: skin.id,
            nome: skin.nome,
            raridade: skin.tipo,
            precoMoedas: skin.precoMoedas,
            precoReais: skin.precoReais,
            isRealMoneyOnly: skin.isRealMoneyOnly,
            emPromocao: skin.emPromocao || false,
            descontoPercentual: skin.descontoPercentual,
            imagemUrl: skin.imagem
          }
        });
      }
    }
    const userCount = await prisma2.user.count();
    if (userCount === 0) {
      for (const user of INITIAL_USERS) {
        await prisma2.user.create({
          data: {
            id: user.id,
            nickname: user.nickname,
            email: user.email,
            role: user.role,
            ossoCoins: user.ossoCoins,
            skinEquipadaId: user.skinEquipadaId,
            status: user.status,
            isGuest: user.isGuest,
            maiorPontuacao: user.stats.maiorPontuacao,
            motoqueirosMordidos: user.stats.motoqueirosMordidos,
            chinelosDesviados: user.stats.chinelosDesviados,
            distanciaKm: user.stats.distanciaKm,
            conquistasDesbloqueadas: user.stats.conquistasDesbloqueadas,
            totalConquistas: user.stats.totalConquistas,
            statusQuebrada: user.stats.statusQuebrada,
            inventarioSkins: JSON.stringify(user.inventarioSkinIds)
          }
        });
      }
    }
    res.json({ message: "Banco de dados populado com sucesso!" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro ao popular o banco." });
  }
});
app.post("/api/auth/login", async (req, res) => {
  const { nickname, email } = req.body;
  try {
    const user = await prisma2.user.findFirst({
      where: {
        OR: [
          { nickname: nickname || "" },
          { email: email || "" }
        ]
      }
    });
    if (!user) {
      return res.status(404).json({ error: "Jogador n\xE3o encontrado na quebrada!" });
    }
    await prisma2.user.update({
      where: { id: user.id },
      data: { ultimoAcesso: /* @__PURE__ */ new Date() }
    });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: "Erro no servidor." });
  }
});
app.post("/api/auth/register", async (req, res) => {
  const { nickname, email } = req.body;
  try {
    const exists = await prisma2.user.findUnique({
      where: { nickname }
    });
    if (exists) {
      return res.status(400).json({ error: "Este Nickname j\xE1 est\xE1 em uso na quebrada!" });
    }
    const newUser = await prisma2.user.create({
      data: {
        nickname,
        email: email || `${nickname.toLowerCase()}@caramelomail.com`,
        ossoCoins: 250,
        inventarioSkins: JSON.stringify(["skin-tradicional"])
      }
    });
    res.json(newUser);
  } catch (error) {
    res.status(500).json({ error: "Erro ao registrar." });
  }
});
app.get("/api/status", async (req, res) => {
  try {
    const userCount = await prisma2.user.count();
    const skinCount = await prisma2.skin.count();
    res.json({
      status: "online",
      database: "connected",
      userCount,
      skinCount,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  } catch (error) {
    res.status(503).json({
      status: "online",
      database: "disconnected",
      error: error?.message || "Banco de dados inacess\xEDvel"
    });
  }
});
app.get("/api/user/sync/:id", async (req, res) => {
  try {
    const user = await prisma2.user.findUnique({
      where: { id: req.params.id }
    });
    if (!user) return res.status(404).json({ error: "Usu\xE1rio n\xE3o encontrado" });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: "Erro ao sincronizar usu\xE1rio." });
  }
});
app.post("/api/game/score", async (req, res) => {
  const { userId, score, motoboys = 0, chinelos = 0, duracaoSegundos = 1, ip = "127.0.0.1" } = req.body;
  if (!userId) return res.status(400).json({ error: "userId obrigat\xF3rio" });
  try {
    const user = await prisma2.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: "Usu\xE1rio n\xE3o encontrado" });
    let antiCheatFlagged = false;
    const pointsPerSec = duracaoSegundos > 0 ? score / duracaoSegundos : score;
    if (pointsPerSec > 2500 || score > 5e5 && duracaoSegundos < 60) {
      antiCheatFlagged = true;
      await prisma2.antiCheatLog.create({
        data: {
          playerId: user.id,
          nickname: user.nickname,
          scoreObtido: Number(score),
          duracaoSegundos: Math.round(duracaoSegundos),
          motoboysMordidos: Number(motoboys),
          motivoSuspeita: `Ganho de pontos abusivo: ${Math.round(pointsPerSec)} pts/s.`,
          status: "Suspeito",
          ip: ip || "127.0.0.1"
        }
      });
    }
    const coinsEarned = Math.floor(score / 50) + motoboys * 15;
    const isNewHighScore = !antiCheatFlagged && score > user.maiorPontuacao;
    const newHighScore = isNewHighScore ? score : user.maiorPontuacao;
    let statusQuebrada = user.statusQuebrada;
    if (newHighScore > 15e4) statusQuebrada = "Lend\xE1rio Alfa da Quebrada";
    else if (newHighScore > 8e4) statusQuebrada = "Terror dos Motoboys";
    else if (newHighScore > 3e4) statusQuebrada = "C\xE3o de Guarda Alerta";
    else if (newHighScore > 1e4) statusQuebrada = "Vira-Lata Esguio";
    const updatedUser = await prisma2.user.update({
      where: { id: user.id },
      data: {
        ossoCoins: { increment: coinsEarned },
        maiorPontuacao: newHighScore,
        motoqueirosMordidos: { increment: Number(motoboys) },
        chinelosDesviados: { increment: Number(chinelos) },
        distanciaKm: { increment: parseFloat((duracaoSegundos * 0.05).toFixed(1)) },
        statusQuebrada
      }
    });
    res.json({
      success: true,
      antiCheatFlagged,
      newHighScore: isNewHighScore,
      coinsEarned,
      user: updatedUser
    });
  } catch (error) {
    console.error("Erro ao registrar pontua\xE7\xE3o:", error);
    res.status(500).json({ error: "Erro ao salvar pontua\xE7\xE3o no banco." });
  }
});
app.post("/api/shop/buy", async (req, res) => {
  const { userId, skinId } = req.body;
  try {
    const user = await prisma2.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: "Usu\xE1rio n\xE3o encontrado" });
    const skin = await prisma2.skin.findUnique({ where: { id: skinId } });
    if (!skin) return res.status(404).json({ error: "Skin n\xE3o encontrada" });
    let inventory = [];
    try {
      inventory = JSON.parse(user.inventarioSkins);
    } catch {
      inventory = ["skin-tradicional"];
    }
    if (inventory.includes(skinId)) {
      return res.status(400).json({ error: "Voc\xEA j\xE1 possui esta skin no banco!" });
    }
    let finalPrice = skin.precoMoedas;
    if (skin.emPromocao && skin.descontoPercentual) {
      finalPrice = Math.round(skin.precoMoedas * (1 - skin.descontoPercentual / 100));
    }
    if (!skin.isRealMoneyOnly && user.ossoCoins < finalPrice) {
      return res.status(400).json({ error: `OssoCoins insuficientes! Necess\xE1rio ${finalPrice} moedas.` });
    }
    inventory.push(skinId);
    const [updatedUser] = await prisma2.$transaction([
      prisma2.user.update({
        where: { id: user.id },
        data: {
          ossoCoins: skin.isRealMoneyOnly ? user.ossoCoins : { decrement: finalPrice },
          inventarioSkins: JSON.stringify(inventory),
          skinEquipadaId: skinId
        }
      }),
      prisma2.transaction.create({
        data: {
          playerId: user.id,
          nickname: user.nickname,
          itemComprado: `Skin: ${skin.nome}`,
          tipoItem: "SKIN",
          valorBrl: skin.isRealMoneyOnly ? skin.precoReais : 0,
          valorOssoCoins: skin.isRealMoneyOnly ? 0 : finalPrice,
          metodo: skin.isRealMoneyOnly ? "PIX" : "OSSOCOINS",
          status: "Aprovado"
        }
      })
    ]);
    res.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error("Erro na compra:", error);
    res.status(500).json({ error: "Erro ao processar compra no banco." });
  }
});
app.post("/api/shop/equip", async (req, res) => {
  const { userId, skinId } = req.body;
  try {
    const user = await prisma2.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: "Usu\xE1rio n\xE3o encontrado" });
    let inventory = [];
    try {
      inventory = JSON.parse(user.inventarioSkins);
    } catch {
      inventory = ["skin-tradicional"];
    }
    if (!inventory.includes(skinId)) {
      return res.status(400).json({ error: "Voc\xEA n\xE3o possui esta skin no invent\xE1rio." });
    }
    const updatedUser = await prisma2.user.update({
      where: { id: user.id },
      data: { skinEquipadaId: skinId }
    });
    res.json({ success: true, user: updatedUser });
  } catch (error) {
    res.status(500).json({ error: "Erro ao equipar skin no banco." });
  }
});
app.get("/api/leaderboard", async (req, res) => {
  try {
    const users = await prisma2.user.findMany({
      where: { status: "Ativo" },
      orderBy: { maiorPontuacao: "desc" },
      take: 100
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar leaderboard." });
  }
});
app.get("/api/admin/metrics", async (req, res) => {
  try {
    const jogadoresAtivos = await prisma2.user.count({ where: { status: "Ativo" } });
    const novosCadastrosHoje = await prisma2.user.count({
      where: { criadoEm: { gte: new Date((/* @__PURE__ */ new Date()).setHours(0, 0, 0, 0)) } }
    });
    const receitaDoDiaBrl = 450.5;
    const antiCheatLogs = await prisma2.antiCheatLog.count({ where: { status: "Suspeito" } });
    res.json({
      jogadoresAtivos,
      receitaDoDiaBrl,
      novosCadastrosHoje,
      antiCheatAlerts: antiCheatLogs
    });
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar m\xE9tricas." });
  }
});
app.get("/api/admin/users", async (req, res) => {
  try {
    const users = await prisma2.user.findMany({ orderBy: { criadoEm: "desc" } });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: "Erro ao listar usu\xE1rios." });
  }
});
app.post("/api/admin/users/:id/ban", async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  try {
    const user = await prisma2.user.update({
      where: { id },
      data: { status: "Banido" }
    });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: "Erro ao banir usu\xE1rio." });
  }
});
app.post("/api/admin/users/:id/add-coins", async (req, res) => {
  const { id } = req.params;
  const { amount } = req.body;
  try {
    const user = await prisma2.user.update({
      where: { id },
      data: { ossoCoins: { increment: Number(amount) } }
    });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: "Erro ao adicionar moedas." });
  }
});
app.get("/api/admin/anticheat", async (req, res) => {
  try {
    const logs = await prisma2.antiCheatLog.findMany({ orderBy: { dataRegistro: "desc" } });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar logs anti-cheat." });
  }
});
app.get("/api/admin/skins", async (req, res) => {
  try {
    const skins = await prisma2.skin.findMany();
    const formattedSkins = skins.map((skin) => ({
      ...skin,
      tipo: skin.raridade,
      // mapeia raridade para tipo
      imagem: skin.imagemUrl
      // mapeia imagemUrl para imagem
    }));
    res.json(formattedSkins);
  } catch (error) {
    res.status(500).json({ error: "Erro ao listar skins." });
  }
});
app.put("/api/admin/skins/:id", async (req, res) => {
  const { id } = req.params;
  const data = req.body;
  try {
    const skin = await prisma2.skin.update({
      where: { id },
      data: {
        nome: data.nome,
        raridade: data.tipo,
        // frontend envia 'tipo'
        precoMoedas: data.precoMoedas,
        precoReais: data.precoReais,
        isRealMoneyOnly: data.isRealMoneyOnly,
        emPromocao: data.emPromocao,
        descontoPercentual: data.descontoPercentual
        // imagemUrl, ativaLoja mantidos
      }
    });
    res.json(skin);
  } catch (error) {
    res.status(500).json({ error: "Erro ao atualizar skin." });
  }
});
app.get("/api/admin/transactions", async (req, res) => {
  try {
    const transactions = await prisma2.transaction.findMany({ orderBy: { dataHora: "desc" } });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar transa\xE7\xF5es." });
  }
});
app.get("/api/gameover-images", async (req, res) => {
  try {
    const images = await prisma2.gameOverImage.findMany({ orderBy: { criadoEm: "desc" } });
    const pinned = images.find((i) => i.isPinned);
    res.json({ images, pinnedId: pinned?.id || null });
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar imagens de game over." });
  }
});
app.post("/api/admin/gameover-images", async (req, res) => {
  const { url, title } = req.body;
  if (!url) return res.status(400).json({ error: "URL obrigat\xF3ria." });
  try {
    const img = await prisma2.gameOverImage.create({ data: { url, title: title || null } });
    res.json(img);
  } catch (error) {
    res.status(500).json({ error: "Erro ao adicionar imagem." });
  }
});
app.delete("/api/admin/gameover-images/:id", async (req, res) => {
  try {
    await prisma2.gameOverImage.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (error) {
    res.status(404).json({ error: "Imagem n\xE3o encontrada." });
  }
});
app.post("/api/admin/gameover-images/pin", async (req, res) => {
  const { id } = req.body;
  try {
    await prisma2.gameOverImage.updateMany({ data: { isPinned: false } });
    if (id) {
      await prisma2.gameOverImage.update({ where: { id }, data: { isPinned: true } });
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Erro ao fixar imagem." });
  }
});
app.post("/api/admin/gameover-images/reset", async (req, res) => {
  try {
    await prisma2.gameOverImage.deleteMany();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Erro ao resetar imagens." });
  }
});
app.post("/api/user/photo", async (req, res) => {
  const { userId, photoUrl } = req.body;
  if (!userId || !photoUrl) return res.status(400).json({ error: "userId e photoUrl obrigat\xF3rios." });
  try {
    const user = await prisma2.user.update({
      where: { id: userId },
      data: { profilePhotoUrl: photoUrl, ultimoAcesso: /* @__PURE__ */ new Date() }
    });
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ error: "Erro ao atualizar foto de perfil." });
  }
});
app.post("/api/payments/asaas/pix", async (req, res) => {
  const { userId, amount, description, tipoItem, itemId, cpfCnpj } = req.body;
  if (!userId || !amount || !description || !tipoItem) {
    return res.status(400).json({ error: "Par\xE2metros obrigat\xF3rios ausentes (userId, amount, description, tipoItem)." });
  }
  try {
    const pixData = await asaasService.generatePixCharge({
      userId,
      amount: Number(amount),
      description,
      tipoItem,
      itemId,
      cpfCnpj
    });
    res.json(pixData);
  } catch (error) {
    console.error("Erro ao gerar PIX Asaas:", error);
    res.status(500).json({ error: error?.message || "Erro ao comunicar com a gateway Asaas." });
  }
});
app.get("/api/payments/asaas/status/:paymentId", async (req, res) => {
  const { paymentId } = req.params;
  try {
    const tx = await prisma2.transaction.findFirst({
      where: { asaasPaymentId: paymentId }
    });
    if (!tx) return res.status(404).json({ error: "Transa\xE7\xE3o n\xE3o encontrada." });
    res.json(tx);
  } catch (error) {
    res.status(500).json({ error: "Erro ao consultar status." });
  }
});
app.post("/api/payments/asaas/webhook", async (req, res) => {
  const { event, payment } = req.body;
  try {
    await asaasService.handleWebhookEvent(event, payment);
    res.status(200).send("OK");
  } catch (error) {
    console.error("Erro no webhook Asaas:", error);
    res.status(500).send("Webhook error");
  }
});
app.get("/api/admin/asaas/config", (req, res) => {
  const apiKey = process.env.ASAAS_API_KEY || "";
  const maskedKey = apiKey.length > 10 ? `${apiKey.substring(0, 8)}...${apiKey.substring(apiKey.length - 4)}` : apiKey;
  res.json({
    asaasEnv: process.env.ASAAS_ENV || "sandbox",
    apiKeyMasked: maskedKey,
    hasApiKey: Boolean(process.env.ASAAS_API_KEY && process.env.ASAAS_API_KEY.length > 10),
    webhookUrl: `http://localhost:3001/api/payments/asaas/webhook`
  });
});
app.post("/api/admin/asaas/config", (req, res) => {
  const { apiKey, asaasEnv } = req.body;
  if (apiKey) process.env.ASAAS_API_KEY = apiKey;
  if (asaasEnv) process.env.ASAAS_ENV = asaasEnv;
  res.json({
    success: true,
    message: "Configura\xE7\xF5es do Asaas salvas com sucesso no servidor!",
    asaasEnv: process.env.ASAAS_ENV,
    hasApiKey: Boolean(process.env.ASAAS_API_KEY && process.env.ASAAS_API_KEY.length > 10)
  });
});
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) {
    return next();
  }
  res.sendFile(path.join(distPath, "index.html"), (err) => {
    if (err) {
      next();
    }
  });
});
app.listen(port, () => {
  console.log(`\u{1F680} Backend Caramelos rodando na porta ${port}`);
});
