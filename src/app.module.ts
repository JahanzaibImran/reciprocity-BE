import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PersonaController } from './controllers/persona.controller';
import { PersonaService } from './services/persona.service';
import { CsvLoaderService } from './services/csv-loader.service';
import { EmbeddingService } from './embedding/embedding.service';
import { User } from './entities/user.entity';
import { EmbeddingModule } from './embedding/embedding.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: 'database.sqlite',
      entities: [User],
      synchronize: true,
    }),
    TypeOrmModule.forFeature([User]),
    EmbeddingModule,
  ],
  controllers: [PersonaController],
  providers: [PersonaService, CsvLoaderService, EmbeddingService],
})
export class AppModule {}