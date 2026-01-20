import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExamOutput } from '../../../common/interfaces/exam.interface';
import { ExamEntity } from '../entities/exam.entity';

@Injectable()
export class ExamRepository {
  private readonly logger = new Logger(ExamRepository.name);

  constructor(
    @InjectRepository(ExamEntity)
    private examRepository: Repository<ExamEntity>,
  ) {}

  async create(
    examData: ExamOutput,
    metadata?: {
      examFileName?: string;
      answerKeyFileName?: string;
    },
  ): Promise<ExamEntity> {
    this.logger.log('Salvando prova no Supabase');

    const exam = this.examRepository.create({
      metadata: examData.metadata,
      questions: examData.questions,
      rawAnswerKey: examData.rawAnswerKey,
      processingDate: new Date(examData.processingDate),
      version: examData.version,
      originalExamFileName: metadata?.examFileName,
      originalAnswerKeyFileName: metadata?.answerKeyFileName,
      status: 'PROCESSED',
    });

    return this.examRepository.save(exam);
  }

  async findAll(filters?: {
    type?: string;
    year?: number;
    institution?: string;
    limit?: number;
    skip?: number;
  }): Promise<ExamEntity[]> {
    const query = this.examRepository.createQueryBuilder('exam');

    if (filters?.type) {
      query.andWhere("exam.metadata->>'type' = :type", { type: filters.type });
    }

    if (filters?.year) {
      query.andWhere("(exam.metadata->>'year')::int = :year", {
        year: filters.year,
      });
    }

    if (filters?.institution) {
      query.andWhere("exam.metadata->>'institution' = :institution", {
        institution: filters.institution,
      });
    }

    if (filters?.limit) {
      query.take(filters.limit);
    }

    if (filters?.skip) {
      query.skip(filters.skip);
    }

    return query.orderBy('exam.createdAt', 'DESC').getMany();
  }

  async findById(id: string): Promise<ExamEntity | null> {
    return this.examRepository.findOne({ where: { id } });
  }

  async findByMetadata(filters: {
    type?: string;
    year?: number;
    edition?: string;
  }): Promise<ExamEntity[]> {
    const query = this.examRepository.createQueryBuilder('exam');

    if (filters.type) {
      query.andWhere("exam.metadata->>'type' = :type", { type: filters.type });
    }

    if (filters.year) {
      query.andWhere("(exam.metadata->>'year')::int = :year", {
        year: filters.year,
      });
    }

    if (filters.edition) {
      query.andWhere("exam.metadata->>'edition' = :edition", {
        edition: filters.edition,
      });
    }

    return query.getMany();
  }

  async countQuestions(): Promise<number> {
    const exams = await this.examRepository.find();
    return exams.reduce((total, exam) => total + exam.questions.length, 0);
  }

  async getStatistics(): Promise<{
    totalExams: number;
    totalQuestions: number;
    byType: Record<string, number>;
    byYear: Record<number, number>;
  }> {
    const exams = await this.examRepository.find();

    const byType: Record<string, number> = {};
    const byYear: Record<number, number> = {};
    let totalQuestions = 0;

    exams.forEach((exam) => {
      const type = exam.metadata.type;
      byType[type] = (byType[type] || 0) + 1;

      const year = exam.metadata.year;
      byYear[year] = (byYear[year] || 0) + 1;

      totalQuestions += exam.questions.length;
    });

    return {
      totalExams: exams.length,
      totalQuestions,
      byType,
      byYear,
    };
  }

  async delete(id: string): Promise<void> {
    await this.examRepository.delete(id);
  }
}
