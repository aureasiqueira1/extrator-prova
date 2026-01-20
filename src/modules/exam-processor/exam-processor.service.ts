import { Injectable, Logger } from '@nestjs/common';
import { ExamOutput } from '../../common/interfaces/exam.interface';
import { ExamEntity } from './entities/exam.entity';
import { ExamRepository } from './repositories/exam.repository';
import { ImageProcessorService } from './services/image-processor.service';
import { PdfExtractorService } from './services/pdf-extractor.service';
import { ValidatorService } from './services/validator.service';

@Injectable()
export class ExamProcessorService {
  private readonly logger = new Logger(ExamProcessorService.name);

  constructor(
    private readonly pdfExtractor: PdfExtractorService,
    private readonly imageProcessor: ImageProcessorService,
    private readonly validator: ValidatorService,
    private readonly examRepository: ExamRepository,
  ) {}

  async processExam(
    examFile: Express.Multer.File,
    answerKeyFile: Express.Multer.File,
  ): Promise<{ exam: ExamOutput; savedExam: ExamEntity }> {
    // MUDOU retorno
    this.logger.log('Iniciando processamento de prova');

    try {
      const rawData = await this.pdfExtractor.extract(
        examFile.buffer,
        answerKeyFile.buffer,
      );

      this.validator.validateStructure(rawData);

      const processedData = rawData.questions.some((q) => q.images?.length)
        ? await this.imageProcessor.processImages(rawData)
        : rawData;

      this.validator.validateCompleteness(processedData);

      const output: ExamOutput = {
        ...processedData,
        processingDate: new Date().toISOString(),
        version: '1.0.0',
      };

      const savedExam = await this.examRepository.create(output, {
        examFileName: examFile.originalname,
        answerKeyFileName: answerKeyFile.originalname,
      });

      this.logger.log(`Prova salva no Supabase com ID: ${savedExam.id}`);
      this.logger.log('Processamento concluído com sucesso');

      return { exam: output, savedExam };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Erro desconhecido';
      const errorStack = error instanceof Error ? error.stack : undefined;

      this.logger.error('Erro no processamento', errorStack);
      throw new Error(`Falha no processamento: ${errorMessage}`);
    }
  }

  async getAllExams(filters?: {
    type?: string;
    year?: number;
    institution?: string;
    page?: number;
    limit?: number;
  }) {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const skip = (page - 1) * limit;

    return this.examRepository.findAll({
      type: filters?.type,
      year: filters?.year,
      institution: filters?.institution,
      limit,
      skip,
    });
  }

  async getExamById(id: string) {
    return this.examRepository.findById(id);
  }

  async getStatistics() {
    return this.examRepository.getStatistics();
  }

  async deleteExam(id: string) {
    return this.examRepository.delete(id);
  }
}
