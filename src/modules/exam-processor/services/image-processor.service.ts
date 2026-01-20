import { Injectable, Logger } from '@nestjs/common';
import sharp from 'sharp';
import { ExamOutput, Image } from '../../../common/interfaces/exam.interface';

@Injectable()
export class ImageProcessorService {
  private readonly logger = new Logger(ImageProcessorService.name);

  async processImages(examData: ExamOutput): Promise<ExamOutput> {
    this.logger.log('Processando imagens');

    const processedQuestions = await Promise.all(
      examData.questions.map(async question => {
        const processedImages = await this.optimizeImages(question.images || []);
        const processedAlternatives = await Promise.all(
          question.alternatives.map(async alt => ({
            ...alt,
            images: await this.optimizeImages(alt.images || []),
          }))
        );

        return {
          ...question,
          images: processedImages,
          alternatives: processedAlternatives,
        };
      })
    );

    return {
      ...examData,
      questions: processedQuestions,
    };
  }

  private async optimizeImages(images: Image[]): Promise<Image[]> {
    return Promise.all(
      images.map(async img => {
        try {
          // Decodifica base64
          const buffer = Buffer.from(img.base64, 'base64');

          // Otimiza com Sharp (converte para WebP, reduz tamanho)
          const optimized = await sharp(buffer)
            .webp({ quality: 85 })
            .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
            .toBuffer();

          const metadata = await sharp(optimized).metadata();

          return {
            ...img,
            format: 'webp' as const,
            base64: optimized.toString('base64'),
            width: metadata.width,
            height: metadata.height,
          };
        } catch (error) {
          this.logger.warn(`Erro ao otimizar imagem ${img.id}`, error.message);
          return img; // Retorna original em caso de erro
        }
      })
    );
  }
}
