import { Controller, Post, Logger } from '@nestjs/common';
import { EmbeddingService } from './embedding.service';

@Controller('embeddings')
export class EmbeddingController {
  private readonly logger = new Logger(EmbeddingController.name);

  constructor(private readonly embeddingService: EmbeddingService) {}

  @Post('generate')
  async generateEmbeddings() {
    try {
      const inputPath = '../../data/user_records.csv';
      const outputPath = '../../data/user_embeddings.csv';

      this.logger.log('Starting embedding generation...');
      await this.embeddingService.processCSVAndGenerateEmbeddings(
        inputPath,
        outputPath,
      );

      return {
        message: 'Embeddings generated successfully',
        outputFile: outputPath,
      };
    } catch (error) {
      this.logger.error('Error generating embeddings:', error);
      throw error;
    }
  }
}
