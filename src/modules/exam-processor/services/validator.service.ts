import { BadRequestException, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { ExamOutput } from '../../../common/interfaces/exam.interface';

const ImageSchema = z.object({
  id: z.string(),
  format: z.enum(['png', 'jpeg', 'webp']),
  base64: z.string(),
  width: z.number().optional(),
  height: z.number().optional(),
  description: z.string().optional(),
});

const AlternativeSchema = z.object({
  letter: z.enum(['A', 'B', 'C', 'D', 'E']),
  text: z.string().min(1),
  images: z.array(ImageSchema).optional(),
});

const QuestionSchema = z.object({
  number: z.number().positive(),
  statement: z.string().min(1),
  alternatives: z.array(AlternativeSchema).length(5),
  correctAnswer: z.enum(['A', 'B', 'C', 'D', 'E']),
  images: z.array(ImageSchema).optional(),
  graphs: z.array(ImageSchema).optional(),
  tables: z.array(ImageSchema).optional(),
  discipline: z.string().optional(),
  topic: z.string().optional(),
  difficulty: z.enum(['FACIL', 'MEDIO', 'DIFICIL']).optional(),
  skills: z.array(z.string()).optional(),
});

const ExamOutputSchema = z.object({
  metadata: z.object({
    type: z.enum(['ENEM', 'CONCURSO', 'VESTIBULAR', 'OUTROS']),
    year: z.number().min(1900).max(2100),
    edition: z.string().optional(),
    discipline: z.string().optional(),
    institution: z.string().optional(),
    applicationDate: z.string().optional(),
    totalQuestions: z.number().positive(),
  }),
  questions: z.array(QuestionSchema),
  rawAnswerKey: z.string().optional(),
  processingDate: z.string().optional(),
  version: z.string().optional(),
});

@Injectable()
export class ValidatorService {
  validateStructure(data: unknown): void {
    try {
      ExamOutputSchema.parse(data);
    } catch (error) {
      throw new BadRequestException(`Estrutura JSON inválida: ${error.message}`);
    }
  }

  validateCompleteness(data: ExamOutput): void {
    // Validações de consistência
    if (data.questions.length !== data.metadata.totalQuestions) {
      throw new BadRequestException(
        `Número de questões (${data.questions.length}) não corresponde ao total declarado (${data.metadata.totalQuestions})`
      );
    }

    // Verifica se todos os números de questão são únicos e sequenciais
    const questionNumbers = data.questions.map(q => q.number).sort((a, b) => a - b);
    const expectedNumbers = Array.from({ length: data.questions.length }, (_, i) => i + 1);

    const hasGaps = questionNumbers.some((num, idx) => num !== expectedNumbers[idx]);
    if (hasGaps) {
      throw new BadRequestException('Questões estão fora de ordem ou com números faltando');
    }

    // Verifica se todas as questões têm resposta
    const questionsWithoutAnswer = data.questions.filter(q => !q.correctAnswer);
    if (questionsWithoutAnswer.length > 0) {
      throw new BadRequestException(
        `${questionsWithoutAnswer.length} questões sem resposta correta`
      );
    }
  }
}
