import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExamProcessorModule } from './modules/exam-processor/exam-processor.module';

const databaseUrl = process.env.DATABASE_URL;
const isSupabase = databaseUrl?.includes('supabase.com');

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: databaseUrl,
      autoLoadEntities: true,
      synchronize: process.env.NODE_ENV !== 'production',
      // Desabilita SSL se não for Supabase
      ssl: false,
    }),
    ExamProcessorModule,
  ],
})
export class AppModule {}
