import { PrismaClient } from '@prisma/client';
import { INITIAL_USERS, INITIAL_SKINS } from '../src/data/initialData';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando Seed do Banco de Dados Caramelo Run...');

  // 1. Inserir Skins
  const skinCount = await prisma.skin.count();
  if (skinCount === 0) {
    console.log(`📦 Inserindo ${INITIAL_SKINS.length} skins oficiais no banco...`);
    for (const skin of INITIAL_SKINS) {
      await prisma.skin.create({
        data: {
          id: skin.id,
          nome: skin.nome,
          raridade: skin.tipo,
          precoMoedas: skin.precoMoedas,
          precoReais: skin.precoReais,
          isRealMoneyOnly: skin.isRealMoneyOnly,
          emPromocao: skin.emPromocao || false,
          descontoPercentual: skin.descontoPercentual,
          imagemUrl: skin.imagem,
        }
      });
    }
    console.log('✅ Skins cadastradas com sucesso!');
  } else {
    console.log(`ℹ️ O banco já possui ${skinCount} skins cadastradas.`);
  }

  // 2. Limpar usuários antigos de teste não listados em INITIAL_USERS
  const initialNicknames = INITIAL_USERS.map(u => u.nickname);
  await prisma.user.deleteMany({
    where: {
      nickname: { notIn: initialNicknames }
    }
  });

  // 3. Inserir Usuários Iniciais
  console.log(`👤 Cadastrando/Atualizando ${INITIAL_USERS.length} usuários no banco de dados...`);
  for (const user of INITIAL_USERS) {
    await prisma.user.upsert({
      where: { nickname: user.nickname },
      update: {
        email: user.email,
        senha: user.senha || 'caramelo123',
        role: user.role,
        ossoCoins: user.ossoCoins,
        skinEquipadaId: user.skinEquipadaId,
        status: user.status,
        maiorPontuacao: user.stats.maiorPontuacao,
        motoqueirosMordidos: user.stats.motoqueirosMordidos,
        chinelosDesviados: user.stats.chinelosDesviados,
        distanciaKm: user.stats.distanciaKm,
        conquistasDesbloqueadas: user.stats.conquistasDesbloqueadas,
        totalConquistas: user.stats.totalConquistas,
        statusQuebrada: user.stats.statusQuebrada,
        inventarioSkins: JSON.stringify(user.inventarioSkinIds)
      },
      create: {
        id: user.id,
        nickname: user.nickname,
        email: user.email,
        senha: user.senha || 'caramelo123',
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
  console.log('✅ Usuários e senhas cadastrados com sucesso no banco!');

  console.log('🎉 Seed do Banco de Dados concluído com sucesso total!');
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
