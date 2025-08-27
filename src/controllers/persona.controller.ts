import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { PersonaService } from '../services/persona.service';
import type { PersonaSelection } from '../models/persona.model'; // Changed to import type

@Controller('persona')
export class PersonaController {
  constructor(private readonly personaService: PersonaService) {}

  @Get('traits')
  getTraits() {
    return this.personaService.getAllTraits();
  }

  @Post('generate')
  async generatePersona(
    @Body() body: { selectedTraitIds: string[]; isSelf: boolean },
  ) {
    return this.personaService.generatePersona(
      body.selectedTraitIds,
      body.isSelf,
    );
  }

  @Post('save/:userId')
  async savePersona(
    @Param('userId') userId: number,
    @Body() selection: PersonaSelection, // This should now work
  ) {
    return this.personaService.savePersonaSelection(userId, selection);
  }

  @Get('matches/:userId')
  async findMatches(@Param('userId') userId: number) {
    return this.personaService.findSimilarUsers(userId);
  }
}
