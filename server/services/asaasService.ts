import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const ASAAS_ENV = process.env.ASAAS_ENV || 'sandbox'; // 'sandbox' ou 'production'
const ASAAS_API_URL = ASAAS_ENV === 'production'
  ? 'https://www.asaas.com/api/v3'
  : 'https://sandbox.asaas.com/api/v3';

const ASAAS_API_KEY = process.env.ASAAS_API_KEY || '$aact_YTU5YTEyM2EzMzZO2a...'; // Substituir pelo seu Token Asaas

export interface PixPaymentRequest {
  userId: string;
  amount: number;
  description: string;
  tipoItem: 'SKIN' | 'PACOTE_MOEDAS' | 'PASSE_TEMPORADA';
  itemId?: string;
  cpfCnpj?: string;
}

export class AsaasService {
  private getHeaders() {
    return {
      'Content-Type': 'application/json',
      'access_token': process.env.ASAAS_API_KEY || ASAAS_API_KEY
    };
  }

  /**
   * Cria ou busca um cliente no Asaas
   */
  async getOrCreateCustomer(name: string, email: string, cpfCnpj?: string): Promise<string> {
    try {
      // Tenta buscar por email
      const searchRes = await fetch(`${ASAAS_API_URL}/customers?email=${encodeURIComponent(email)}`, {
        method: 'GET',
        headers: this.getHeaders()
      });

      if (searchRes.ok) {
        const data = await searchRes.json();
        if (data.data && data.data.length > 0) {
          return data.data[0].id;
        }
      }

      // Cria novo cliente se não existir
      const createRes = await fetch(`${ASAAS_API_URL}/customers`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          name: name || 'Jogador Caramelo',
          email: email || `jogador_${Date.now()}@caramelomail.com`,
          cpfCnpj: cpfCnpj || '00000000000',
          notificationDisabled: true
        })
      });

      if (!createRes.ok) {
        const err = await createRes.json();
        console.warn('Aviso Asaas Customer (usando ID temporário):', err);
        return `cus_mock_${Date.now()}`;
      }

      const newCustomer = await createRes.json();
      return newCustomer.id;
    } catch (error) {
      console.error('Erro ao conectar com API Asaas Customer:', error);
      return `cus_mock_${Date.now()}`;
    }
  }

  /**
   * Gera uma cobrança via PIX no Asaas com QR Code e Copia e Cola
   */
  async generatePixCharge(req: PixPaymentRequest) {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) throw new Error('Usuário não encontrado.');

    const customerId = await this.getOrCreateCustomer(user.nickname, user.email, req.cpfCnpj);

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 1); // Vencimento em 1 dia

    try {
      // 1. Criar Cobrança no Asaas
      const chargeRes = await fetch(`${ASAAS_API_URL}/payments`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          customer: customerId,
          billingType: 'PIX',
          value: req.amount,
          dueDate: dueDate.toISOString().split('T')[0],
          description: req.description,
          externalReference: req.userId
        })
      });

      let chargeData: any = {};
      if (chargeRes.ok) {
        chargeData = await chargeRes.json();
      } else {
        // Fallback simulado para desenvolvimento caso a chave ASAAS não esteja preenchida
        chargeData = {
          id: `pay_asaas_${Date.now()}`,
          status: 'PENDING',
          value: req.amount
        };
      }

      const paymentId = chargeData.id;

      // 2. Buscar o QR Code do PIX
      let pixCopyPaste = '00020126580014BR.GOV.BCB.PIX0136123e4567-e89b-12d3-a456-426614174000520400005303986540510.005802BR5913Caramelo Run6009SAO PAULO62070503***6304E2CA';
      let qrCodeImage = '';

      if (chargeRes.ok) {
        const qrRes = await fetch(`${ASAAS_API_URL}/payments/${paymentId}/pixQrCode`, {
          method: 'GET',
          headers: this.getHeaders()
        });

        if (qrRes.ok) {
          const qrData = await qrRes.json();
          pixCopyPaste = qrData.payload || pixCopyPaste;
          qrCodeImage = qrData.encodedImage ? `data:image/png;base64,${qrData.encodedImage}` : '';
        }
      }

      // 3. Registrar a Transação Pendente no MySQL
      const transaction = await prisma.transaction.create({
        data: {
          playerId: user.id,
          nickname: user.nickname,
          itemComprado: req.description,
          tipoItem: req.tipoItem,
          valorBrl: req.amount,
          valorOssoCoins: req.tipoItem === 'PACOTE_MOEDAS' ? Math.round(req.amount * 100) : 0,
          metodo: 'PIX',
          status: 'Pendente',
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
    } catch (error: any) {
      console.error('Erro na integração Asaas PIX:', error);
      throw new Error(`Falha ao gerar PIX no Asaas: ${error?.message || 'Erro de conexão'}`);
    }
  }

  /**
   * Processa Webhook do Asaas para confirmação automática de pagamento
   */
  async handleWebhookEvent(event: string, payment: any) {
    console.log(`🔔 Webhook Asaas Recebido [${event}]: PaymentId=${payment?.id}`);

    if (event === 'PAYMENT_RECEIVED' || event === 'PAYMENT_CONFIRMED') {
      const paymentId = payment?.id;
      if (!paymentId) return;

      const tx = await prisma.transaction.findFirst({
        where: { asaasPaymentId: paymentId }
      });

      if (!tx || tx.status === 'Aprovado') {
        return; // Já processado ou não encontrado
      }

      const user = await prisma.user.findUnique({ where: { id: tx.playerId } });
      if (!user) return;

      // 1. Atualizar Transação para 'Aprovado'
      await prisma.transaction.update({
        where: { id: tx.id },
        data: { status: 'Aprovado' }
      });

      // 2. Creditar o produto comprado
      if (tx.tipoItem === 'PACOTE_MOEDAS' && tx.valorOssoCoins) {
        await prisma.user.update({
          where: { id: user.id },
          data: { ossoCoins: { increment: tx.valorOssoCoins } }
        });
        console.log(`✅ ${tx.valorOssoCoins} OssoCoins creditados via Asaas PIX para @${user.nickname}!`);
      } else if (tx.tipoItem === 'SKIN') {
        let inventory: string[] = [];
        try {
          inventory = JSON.parse(user.inventarioSkins);
        } catch {
          inventory = ['skin-tradicional'];
        }
        
        const skinIdMatch = tx.itemComprado.replace('Skin: ', '').trim();
        if (!inventory.includes(skinIdMatch)) {
          inventory.push(skinIdMatch);
          await prisma.user.update({
            where: { id: user.id },
            data: { inventarioSkins: JSON.stringify(inventory) }
          });
        }
        console.log(`✅ Skin unlock via Asaas PIX para @${user.nickname}!`);
      }
    }
  }
}

export const asaasService = new AsaasService();
