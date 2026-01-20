import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { ExamProcessorService } from './exam-processor.service';

interface UploadedFilesType {
  exam?: Express.Multer.File[];
  answerKey?: Express.Multer.File[];
}

@Controller('exam-processor')
export class ExamProcessorController {
  constructor(private readonly examProcessorService: ExamProcessorService) {}

  @Post('process')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'exam', maxCount: 1 },
        { name: 'answerKey', maxCount: 1 },
      ],
      {
        limits: {
          fileSize: 50 * 1024 * 1024,
        },
      },
    ),
  )
  async processExam(@UploadedFiles() files: UploadedFilesType) {
    if (!files || !files.exam || !files.answerKey) {
      throw new BadRequestException(
        'Ambos os arquivos são obrigatórios: exam e answerKey',
      );
    }

    const examFile = files.exam[0];
    const answerKeyFile = files.answerKey[0];

    const result = await this.examProcessorService.processExam(
      examFile,
      answerKeyFile,
    );

    return {
      message: 'Prova processada e salva com sucesso',
      examId: result.savedExam.id,
      exam: result.exam,
    };
  }

  // Listar todas as provas
  @Get('exams')
  async getAllExams(
    @Query('type') type?: string,
    @Query('year') year?: string,
    @Query('institution') institution?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const exams = await this.examProcessorService.getAllExams({
      type,
      year: year ? parseInt(year) : undefined,
      institution,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 10,
    });

    return {
      total: exams.length,
      exams: exams.map((exam) => ({
        id: exam.id,
        metadata: exam.metadata,
        totalQuestions: exam.questions.length,
        processingDate: exam.processingDate,
        originalExamFileName: exam.originalExamFileName,
      })),
    };
  }

  // Buscar prova por ID
  @Get('exams/:id')
  async getExamById(@Param('id') id: string) {
    const exam = await this.examProcessorService.getExamById(id);

    if (!exam) {
      throw new NotFoundException(`Prova com ID ${id} não encontrada`);
    }

    return exam;
  }

  // Buscar apenas questões de uma prova
  @Get('exams/:id/questions')
  async getQuestions(@Param('id') id: string) {
    const exam = await this.examProcessorService.getExamById(id);

    if (!exam) {
      throw new NotFoundException(`Prova com ID ${id} não encontrada`);
    }

    return {
      metadata: exam.metadata,
      totalQuestions: exam.questions.length,
      questions: exam.questions,
    };
  }

  // Estatísticas
  @Get('statistics')
  async getStatistics() {
    return this.examProcessorService.getStatistics();
  }

  // Deletar prova
  @Delete('exams/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteExam(@Param('id') id: string) {
    await this.examProcessorService.deleteExam(id);
  }

  @Post('health')
  @HttpCode(HttpStatus.OK)
  healthCheck() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'exam-processor',
      version: '1.0.0',
    };
  }
}
