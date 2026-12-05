import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { PrismaClient } from '@prisma/client';
import { INITIAL_USERS, INITIAL_SKINS } from '../src/data/initialData';
import { asaasService } from './services/asaasService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();
const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Servir arquivos estáticos do frontend (pasta dist compilada pelo Vite)
let distPath = path.resolve(process.cwd(), 'dist');
if (!fs.existsSync(distPath)) {
  distPath = path.join(__dirname, 'dist');
}
if (!fs.existsSync(distPath)) {
  distPath = path.join(__dirname, '../dist');
}
app.use(express.static(distPath));

// Seed Endpoint (Rodar 1x para popular o banco)
app.post('/api/seed', async (req, res) => {
  try {
    const skinCount = await prisma.skin.count();
    if (skinCount === 0) {
      // Inserir Skins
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
    }

    const userCount = await prisma.user.count();
    if (userCount === 0) {
      // Inserir Usuários Iniciais (incluindo o Root e Admin)
      for (const user of INITIAL_USERS) {
        await prisma.user.create({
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
    res.json({ message: 'Banco de dados populado com sucesso!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao popular o banco.' });
  }
});

// Autenticação (Login)
app.post('/api/auth/login', async (req, res) => {
  const { nickname, email } = req.body;
  
  try {
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { nickname: nickname || '' },
          { email: email || '' }
        ]
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'Jogador não encontrado na quebrada!' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { ultimoAcesso: new Date() }
    });

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor.' });
  }
});

// Autenticação (Registro)
app.post('/api/auth/register', async (req, res) => {
  const { nickname, email } = req.body;
  
  try {
    const exists = await prisma.user.findUnique({
      where: { nickname: nickname }
    });

    if (exists) {
      return res.status(400).json({ error: 'Este Nickname já está em uso na quebrada!' });
    }

    const newUser = await prisma.user.create({
      data: {
        nickname,
        email: email || `${nickname.toLowerCase()}@caramelomail.com`,
        ossoCoins: 250,
        inventarioSkins: JSON.stringify(['skin-tradicional'])
      }
    });

    res.json(newUser);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao registrar.' });
  }
});

// Status da Conexão com o Banco de Dados e Servidor
app.get('/api/status', async (req, res) => {
  try {
    const userCount = await prisma.user.count();
    const skinCount = await prisma.skin.count();
    res.json({
      status: 'online',
      database: 'connected',
      userCount,
      skinCount,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    res.status(503).json({
      status: 'online',
      database: 'disconnected',
      error: error?.message || 'Banco de dados inacessível'
    });
  }
});

// Sincronizar dados do usuário
app.get('/api/user/sync/:id', async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id }
    });
    if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao sincronizar usuário.' });
  }
});

// Envio de Pontuação de Gameplay (com Anti-Cheat integrado ao Banco)
app.post('/api/game/score', async (req, res) => {
  const { userId, score, motoboys = 0, chinelos = 0, duracaoSegundos = 1, ip = '127.0.0.1' } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId obrigatório' });

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });

    let antiCheatFlagged = false;
    const pointsPerSec = duracaoSegundos > 0 ? score / duracaoSegundos : score;
    if (pointsPerSec > 2500 || (score > 500000 && duracaoSegundos < 60)) {
      antiCheatFlagged = true;
      await prisma.antiCheatLog.create({
        data: {
          playerId: user.id,
          nickname: user.nickname,
          scoreObtido: Number(score),
          duracaoSegundos: Math.round(duracaoSegundos),
          motoboysMordidos: Number(motoboys),
          motivoSuspeita: `Ganho de pontos abusivo: ${Math.round(pointsPerSec)} pts/s.`,
          status: 'Suspeito',
          ip: ip || '127.0.0.1'
        }
      });
    }

    const coinsEarned = Math.floor(score / 50) + motoboys * 15;
    const isNewHighScore = !antiCheatFlagged && score > user.maiorPontuacao;
    const newHighScore = isNewHighScore ? score : user.maiorPontuacao;

    let statusQuebrada = user.statusQuebrada;
    if (newHighScore > 150000) statusQuebrada = 'Lendário Alfa da Quebrada';
    else if (newHighScore > 80000) statusQuebrada = 'Terror dos Motoboys';
    else if (newHighScore > 30000) statusQuebrada = 'Cão de Guarda Alerta';
    else if (newHighScore > 10000) statusQuebrada = 'Vira-Lata Esguio';

    const updatedUser = await prisma.user.update({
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
    console.error('Erro ao registrar pontuação:', error);
    res.status(500).json({ error: 'Erro ao salvar pontuação no banco.' });
  }
});

// Comprar Skin e salvar no Banco
app.post('/api/shop/buy', async (req, res) => {
  const { userId, skinId } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });

    const skin = await prisma.skin.findUnique({ where: { id: skinId } });
    if (!skin) return res.status(404).json({ error: 'Skin não encontrada' });

    let inventory: string[] = [];
    try {
      inventory = JSON.parse(user.inventarioSkins);
    } catch {
      inventory = ['skin-tradicional'];
    }

    if (inventory.includes(skinId)) {
      return res.status(400).json({ error: 'Você já possui esta skin no banco!' });
    }

    let finalPrice = skin.precoMoedas;
    if (skin.emPromocao && skin.descontoPercentual) {
      finalPrice = Math.round(skin.precoMoedas * (1 - skin.descontoPercentual / 100));
    }

    if (!skin.isRealMoneyOnly && user.ossoCoins < finalPrice) {
      return res.status(400).json({ error: `OssoCoins insuficientes! Necessário ${finalPrice} moedas.` });
    }

    inventory.push(skinId);

    const [updatedUser] = await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          ossoCoins: skin.isRealMoneyOnly ? user.ossoCoins : { decrement: finalPrice },
          inventarioSkins: JSON.stringify(inventory),
          skinEquipadaId: skinId
        }
      }),
      prisma.transaction.create({
        data: {
          playerId: user.id,
          nickname: user.nickname,
          itemComprado: `Skin: ${skin.nome}`,
          tipoItem: 'SKIN',
          valorBrl: skin.isRealMoneyOnly ? skin.precoReais : 0,
          valorOssoCoins: skin.isRealMoneyOnly ? 0 : finalPrice,
          metodo: skin.isRealMoneyOnly ? 'PIX' : 'OSSOCOINS',
          status: 'Aprovado'
        }
      })
    ]);

    res.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error('Erro na compra:', error);
    res.status(500).json({ error: 'Erro ao processar compra no banco.' });
  }
});

// Equipar Skin no Banco
app.post('/api/shop/equip', async (req, res) => {
  const { userId, skinId } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });

    let inventory: string[] = [];
    try {
      inventory = JSON.parse(user.inventarioSkins);
    } catch {
      inventory = ['skin-tradicional'];
    }

    if (!inventory.includes(skinId)) {
      return res.status(400).json({ error: 'Você não possui esta skin no inventário.' });
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { skinEquipadaId: skinId }
    });

    res.json({ success: true, user: updatedUser });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao equipar skin no banco.' });
  }
});

// Leaderboard
app.get('/api/leaderboard', async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: { status: 'Ativo' },
      orderBy: { maiorPontuacao: 'desc' },
      take: 100
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar leaderboard.' });
  }
});

// ==========================================
// ADMIN ROUTES (Root Master)
// ==========================================

// Visão Geral (Métricas)
app.get('/api/admin/metrics', async (req, res) => {
  try {
    const jogadoresAtivos = await prisma.user.count({ where: { status: 'Ativo' } });
    const novosCadastrosHoje = await prisma.user.count({ 
      where: { criadoEm: { gte: new Date(new Date().setHours(0,0,0,0)) } } 
    });
    // Receita mockada para demonstração (ou sum de transacoes se existissem)
    const receitaDoDiaBrl = 450.50; 
    const antiCheatLogs = await prisma.antiCheatLog.count({ where: { status: 'Suspeito' } });

    res.json({
      jogadoresAtivos,
      receitaDoDiaBrl,
      novosCadastrosHoje,
      antiCheatAlerts: antiCheatLogs
    });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar métricas.' });
  }
});

// Listar todos os usuários
app.get('/api/admin/users', async (req, res) => {
  try {
    const users = await prisma.user.findMany({ orderBy: { criadoEm: 'desc' } });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar usuários.' });
  }
});

// Banir usuário
app.post('/api/admin/users/:id/ban', async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  try {
    const user = await prisma.user.update({
      where: { id },
      data: { status: 'Banido' }
    });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao banir usuário.' });
  }
});

// Adicionar Moedas (OssoCoins)
app.post('/api/admin/users/:id/add-coins', async (req, res) => {
  const { id } = req.params;
  const { amount } = req.body;
  try {
    const user = await prisma.user.update({
      where: { id },
      data: { ossoCoins: { increment: Number(amount) } }
    });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao adicionar moedas.' });
  }
});

// Listar logs Anti-Cheat
app.get('/api/admin/anticheat', async (req, res) => {
  try {
    const logs = await prisma.antiCheatLog.findMany({ orderBy: { dataRegistro: 'desc' } });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar logs anti-cheat.' });
  }
});

// Listar todas as Skins
app.get('/api/admin/skins', async (req, res) => {
  try {
    const skins = await prisma.skin.findMany();
    // Converter de volta para o formato esperado pelo frontend
    const formattedSkins = skins.map(skin => ({
      ...skin,
      tipo: skin.raridade, // mapeia raridade para tipo
      imagem: skin.imagemUrl // mapeia imagemUrl para imagem
    }));
    res.json(formattedSkins);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar skins.' });
  }
});

// Atualizar Skin (LiveOps)
app.put('/api/admin/skins/:id', async (req, res) => {
  const { id } = req.params;
  const data = req.body;
  try {
    const skin = await prisma.skin.update({
      where: { id },
      data: {
        nome: data.nome,
        raridade: data.tipo, // frontend envia 'tipo'
        precoMoedas: data.precoMoedas,
        precoReais: data.precoReais,
        isRealMoneyOnly: data.isRealMoneyOnly,
        emPromocao: data.emPromocao,
        descontoPercentual: data.descontoPercentual,
        // imagemUrl, ativaLoja mantidos
      }
    });
    res.json(skin);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar skin.' });
  }
});

// Listar transações
app.get('/api/admin/transactions', async (req, res) => {
  try {
    const transactions = await prisma.transaction.findMany({ orderBy: { dataHora: 'desc' } });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar transações.' });
  }
});

// ==========================================
// GAME OVER IMAGES — API Global
// ==========================================

app.get('/api/gameover-images', async (req, res) => {
  try {
    const images = await prisma.gameOverImage.findMany({ orderBy: { criadoEm: 'desc' } });
    const pinned = images.find(i => i.isPinned);
    res.json({ images, pinnedId: pinned?.id || null });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar imagens de game over.' });
  }
});

app.post('/api/admin/gameover-images', async (req, res) => {
  const { url, title } = req.body;
  if (!url) return res.status(400).json({ error: 'URL obrigatória.' });
  try {
    const img = await prisma.gameOverImage.create({ data: { url, title: title || null } });
    res.json(img);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao adicionar imagem.' });
  }
});

app.delete('/api/admin/gameover-images/:id', async (req, res) => {
  try {
    await prisma.gameOverImage.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (error) {
    res.status(404).json({ error: 'Imagem não encontrada.' });
  }
});

app.post('/api/admin/gameover-images/pin', async (req, res) => {
  const { id } = req.body;
  try {
    await prisma.gameOverImage.updateMany({ data: { isPinned: false } });
    if (id) {
      await prisma.gameOverImage.update({ where: { id }, data: { isPinned: true } });
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao fixar imagem.' });
  }
});

app.post('/api/admin/gameover-images/reset', async (req, res) => {
  try {
    await prisma.gameOverImage.deleteMany();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao resetar imagens.' });
  }
});

// ==========================================
// ATUALIZAR FOTO DE PERFIL
// ==========================================

app.post('/api/user/photo', async (req, res) => {
  const { userId, photoUrl } = req.body;
  if (!userId || !photoUrl) return res.status(400).json({ error: 'userId e photoUrl obrigatórios.' });
  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { profilePhotoUrl: photoUrl, ultimoAcesso: new Date() }
    });
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar foto de perfil.' });
  }
});

// ==========================================
// INTEGRAÇÃO BANCO ASAAS (PIX / Webhook)
// ==========================================

// 1. Gerar Cobrança PIX no Asaas
app.post('/api/payments/asaas/pix', async (req, res) => {
  const { userId, amount, description, tipoItem, itemId, cpfCnpj } = req.body;

  if (!userId || !amount || !description || !tipoItem) {
    return res.status(400).json({ error: 'Parâmetros obrigatórios ausentes (userId, amount, description, tipoItem).' });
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
  } catch (error: any) {
    console.error('Erro ao gerar PIX Asaas:', error);
    res.status(500).json({ error: error?.message || 'Erro ao comunicar com a gateway Asaas.' });
  }
});

// 2. Checar Status de Cobrança no Asaas
app.get('/api/payments/asaas/status/:paymentId', async (req, res) => {
  const { paymentId } = req.params;
  try {
    const tx = await prisma.transaction.findFirst({
      where: { asaasPaymentId: paymentId }
    });

    if (!tx) return res.status(404).json({ error: 'Transação não encontrada.' });
    res.json(tx);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao consultar status.' });
  }
});

// 3. Webhook de Notificação Automática do Asaas
app.post('/api/payments/asaas/webhook', async (req, res) => {
  const { event, payment } = req.body;

  try {
    await asaasService.handleWebhookEvent(event, payment);
    res.status(200).send('OK');
  } catch (error) {
    console.error('Erro no webhook Asaas:', error);
    res.status(500).send('Webhook error');
  }
});

// 4. Admin - Obter Configurações do Asaas
app.get('/api/admin/asaas/config', (req, res) => {
  const apiKey = process.env.ASAAS_API_KEY || '';
  const maskedKey = apiKey.length > 10 ? `${apiKey.substring(0, 8)}...${apiKey.substring(apiKey.length - 4)}` : apiKey;
  
  res.json({
    asaasEnv: process.env.ASAAS_ENV || 'sandbox',
    apiKeyMasked: maskedKey,
    hasApiKey: Boolean(process.env.ASAAS_API_KEY && process.env.ASAAS_API_KEY.length > 10),
    webhookUrl: `http://localhost:3001/api/payments/asaas/webhook`
  });
});

// 5. Admin - Salvar Configurações do Asaas
app.post('/api/admin/asaas/config', (req, res) => {
  const { apiKey, asaasEnv } = req.body;

  if (apiKey) process.env.ASAAS_API_KEY = apiKey;
  if (asaasEnv) process.env.ASAAS_ENV = asaasEnv;

  res.json({
    success: true,
    message: 'Configurações do Asaas salvas com sucesso no servidor!',
    asaasEnv: process.env.ASAAS_ENV,
    hasApiKey: Boolean(process.env.ASAAS_API_KEY && process.env.ASAAS_API_KEY.length > 10)
  });
});

// Rota Fallback para Single Page Application (SPA React)
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  res.sendFile(path.join(distPath, 'index.html'), (err) => {
    if (err) {
      next();
    }
  });
});

app.listen(port, () => {
  console.log(`🚀 Backend Caramelos rodando na porta ${port}`);
});
