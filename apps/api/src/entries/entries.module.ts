import { Module } from '@nestjs/common';
import { EntriesController } from './entries.controller.js';
import { EntriesService } from './entries.service.js';
import { ImportService } from './import.service.js';

@Module({ controllers: [EntriesController], providers: [EntriesService, ImportService] })
export class EntriesModule {}
