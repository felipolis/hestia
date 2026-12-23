import {
  type CreateEntryInput,
  createEntrySchema,
  deleteEntryQuerySchema,
  type EntryScope,
  forecastQuerySchema,
  type ImportInput,
  type ImportResult,
  idParamSchema,
  importSchema,
  type MonthView,
  monthParamSchema,
  type PayBillInput,
  payBillSchema,
  type Series,
  setPaidSchema,
  type UpdateEntryInput,
  updateEntrySchema,
} from '@hestia/contracts';
import type { MonthBalance } from '@hestia/money';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentSession } from '../auth/session.guard.js';
import type { Session } from '../auth/sessions.js';
import { EntriesService } from './entries.service.js';
import { ImportService } from './import.service.js';

@Controller()
export class EntriesController {
  constructor(
    private readonly entries: EntriesService,
    private readonly importer: ImportService,
  ) {}

  @Get('months/:month')
  readMonth(
    @CurrentSession() session: Session,
    @Param({ schema: monthParamSchema }) { month }: { month: string },
  ): Promise<MonthView> {
    return this.entries.readMonth(session, month);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('months/:month/bill')
  payBill(
    @CurrentSession() session: Session,
    @Param({ schema: monthParamSchema }) { month }: { month: string },
    @Body({ schema: payBillSchema }) input: PayBillInput,
  ): Promise<void> {
    return this.entries.payBill(session, month, input);
  }

  @Get('forecast')
  readForecast(
    @CurrentSession() session: Session,
    @Query({ schema: forecastQuerySchema }) range: { from: string; to: string },
  ): Promise<MonthBalance[]> {
    return this.entries.readForecast(session, range);
  }

  @Get('series')
  listSeries(@CurrentSession() session: Session): Promise<Series[]> {
    return this.entries.listSeries(session);
  }

  @Post('entries')
  create(
    @CurrentSession() session: Session,
    @Body({ schema: createEntrySchema }) input: CreateEntryInput,
  ): Promise<{ id: string }> {
    return this.entries.create(session, input);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Put('entries/:id')
  update(
    @CurrentSession() session: Session,
    @Param({ schema: idParamSchema }) { id }: { id: string },
    @Body({ schema: updateEntrySchema }) input: UpdateEntryInput,
  ): Promise<void> {
    return this.entries.update(session, id, input);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Patch('entries/:id')
  setPaid(
    @CurrentSession() session: Session,
    @Param({ schema: idParamSchema }) { id }: { id: string },
    @Body({ schema: setPaidSchema }) { paid }: { paid: boolean },
  ): Promise<void> {
    return this.entries.setPaid(session, id, paid);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete('entries/:id')
  delete(
    @CurrentSession() session: Session,
    @Param({ schema: idParamSchema }) { id }: { id: string },
    @Query({ schema: deleteEntryQuerySchema }) { scope }: { scope: EntryScope },
  ): Promise<void> {
    return this.entries.delete(session, id, scope);
  }

  @Post('import')
  import(
    @CurrentSession() session: Session,
    @Body({ schema: importSchema }) input: ImportInput,
  ): Promise<ImportResult> {
    return this.importer.import(session, input);
  }
}
