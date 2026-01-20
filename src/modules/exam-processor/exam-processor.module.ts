import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExamEntity } from './entities/exam.entity';
import { ExamProcessorController } from './exam-processor.controller';
import { ExamProcessorService } from './exam-processor.service';
import { ExamRepository } from './repositories/exam.repository';
import { ImageProcessorService } from './services/image-processor.service';
import { PdfExtractorService } from './services/pdf-extractor.service';
import { ValidatorService } from './services/validator.service';

@Module({
  imports: [TypeOrmModule.forFeature([ExamEntity])],
  controllers: [ExamProcessorController],
  providers: [
    ExamProcessorService,
    PdfExtractorService,
    ImageProcessorService,
    ValidatorService,
    ExamRepository,
  ],
})
export class ExamProcessorModule {}
