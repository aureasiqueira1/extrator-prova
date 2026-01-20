// src/modules/exam-processor/services/pdf-extractor.service.ts

import Anthropic from '@anthropic-ai/sdk';
import { Injectable, Logger } from '@nestjs/common';
import { ExamOutput } from '../../../common/interfaces/exam.interface';

@Injectable()
export class PdfExtractorService {
  private readonly logger = new Logger(PdfExtractorService.name);
  private readonly client: Anthropic;

  constructor() {
    this.client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }

  async extract(
    examBuffer: Buffer,
    answerKeyBuffer: Buffer,
  ): Promise<ExamOutput> {
    this.logger.log('Enviando PDFs para Claude API');

    const examBase64 = examBuffer.toString('base64');
    const answerKeyBase64 = answerKeyBuffer.toString('base64');

    const response = await this.client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 16000,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'document',
              source: {
                type: 'base64',
                media_type: 'application/pdf',
                data: examBase64,
              },
              cache_control: { type: 'ephemeral' },
            },
            {
              type: 'document',
              source: {
                type: 'base64',
                media_type: 'application/pdf',
                data: answerKeyBase64,
              },
              cache_control: { type: 'ephemeral' },
            },
            {
              type: 'text',
              text: this.buildExtractionPrompt(),
            },
          ] as Anthropic.MessageParam['content'],
        } as Anthropic.MessageParam,
      ],
    });

    const textContent = response.content.find(
      (c): c is Anthropic.TextBlock => c.type === 'text',
    );

    if (!textContent) {
      throw new Error('Claude não retornou conteúdo texto');
    }

    const parsed: unknown = JSON.parse(textContent.text);

    if (!this.isValidExamOutput(parsed)) {
      throw new Error('Resposta da API não possui estrutura válida');
    }

    return parsed;
  }

  private isValidExamOutput(data: unknown): data is ExamOutput {
    if (typeof data !== 'object' || data === null) return false;

    const obj = data as Record<string, unknown>;

    return (
      typeof obj.metadata === 'object' &&
      obj.metadata !== null &&
      Array.isArray(obj.questions)
    );
  }

  private buildExtractionPrompt(): string {
    return `
Você é um especialista em extração de dados de provas acadêmicas.

TAREFA:
Analise os dois PDFs fornecidos (prova e gabarito) e extraia TODAS as informações em um JSON estruturado.

INSTRUÇÕES:
1. Identifique o tipo de prova (ENEM, concurso, vestibular)
2. Extraia metadados (ano, edição, disciplina, instituição)
3. Para cada questão, extraia:
   - Número da questão
   - Enunciado completo (preservando formatação)
   - Todas as alternativas (A, B, C, D, E)
   - Resposta correta (correlacionando com gabarito)
   - Imagens, gráficos e tabelas (como base64)
4. Mantenha referências visuais (ex: "conforme gráfico acima")
5. Se houver tabelas, extraia como imagem E tente extrair dados estruturados

FORMATO DE SAÍDA (JSON):
{
  "metadata": {
    "type": "ENEM",
    "year": 2023,
    "edition": "PPL",
    "discipline": "Matemática e suas Tecnologias",
    "institution": "INEP",
    "applicationDate": "2023-11-05",
    "totalQuestions": 45
  },
  "questions": [
    {
      "number": 1,
      "statement": "Texto completo do enunciado...",
      "alternatives": [
        {
          "letter": "A",
          "text": "Texto da alternativa A",
          "images": []
        }
      ],
      "correctAnswer": "C",
      "images": [
        {
          "id": "img_q1_1",
          "format": "png",
          "base64": "iVBORw0KGgo...",
          "description": "Gráfico de função quadrática"
        }
      ],
      "discipline": "Matemática",
      "topic": "Funções Quadráticas"
    }
  ],
  "rawAnswerKey": "01-C 02-A 03-D..."
}

REGRAS IMPORTANTES:
- Não pule nenhuma questão
- Mantenha a ordem original
- Se não conseguir extrair algo, marque como null
- Preserve formatação matemática (LaTeX se possível)
- Descreva brevemente cada imagem
- Correlacione corretamente questões com respostas do gabarito

Retorne APENAS o JSON, sem texto adicional.
`;
  }
}
