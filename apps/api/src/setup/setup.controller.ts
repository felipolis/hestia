import {
  archiveSchema,
  type CategoryInput,
  type Currency,
  categoryInputSchema,
  type HomeSettingsInput,
  type HomeSetup,
  homeSettingsSchema,
  idParamSchema,
  type PaymentMethodInput,
  paymentMethodInputSchema,
  updateCurrencySchema,
} from '@hestia/contracts';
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
} from '@nestjs/common';
import { CurrentSession } from '../auth/session.guard.js';
import type { Session } from '../auth/sessions.js';
import { SetupService } from './setup.service.js';

@Controller('setup')
export class SetupController {
  constructor(private readonly setup: SetupService) {}

  @Get()
  read(@CurrentSession() session: Session): Promise<HomeSetup> {
    return this.setup.read(session);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Put()
  saveSettings(
    @CurrentSession() session: Session,
    @Body({ schema: homeSettingsSchema }) input: HomeSettingsInput,
  ): Promise<void> {
    return this.setup.saveSettings(session, input);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Put('currency')
  changeCurrency(
    @CurrentSession() session: Session,
    @Body({ schema: updateCurrencySchema }) { currency }: { currency: Currency },
  ): Promise<void> {
    return this.setup.changeCurrency(session, currency);
  }

  @Post('categories')
  addCategory(
    @CurrentSession() session: Session,
    @Body({ schema: categoryInputSchema }) input: CategoryInput,
  ): Promise<{ id: string }> {
    return this.setup.addCategory(session, input);
  }

  @Put('categories/:id')
  updateCategory(
    @CurrentSession() session: Session,
    @Param({ schema: idParamSchema }) { id }: { id: string },
    @Body({ schema: categoryInputSchema }) input: CategoryInput,
  ): Promise<{ id: string }> {
    return this.setup.updateCategory(session, id, input);
  }

  @Patch('categories/:id')
  archiveCategory(
    @CurrentSession() session: Session,
    @Param({ schema: idParamSchema }) { id }: { id: string },
    @Body({ schema: archiveSchema }) { archived }: { archived: boolean },
  ): Promise<{ id: string }> {
    return this.setup.archive(session, 'categories', id, archived);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete('categories/:id')
  deleteCategory(
    @CurrentSession() session: Session,
    @Param({ schema: idParamSchema }) { id }: { id: string },
  ): Promise<void> {
    return this.setup.delete(session, 'categories', id);
  }

  @Post('payment-methods')
  addPaymentMethod(
    @CurrentSession() session: Session,
    @Body({ schema: paymentMethodInputSchema }) input: PaymentMethodInput,
  ): Promise<{ id: string }> {
    return this.setup.addPaymentMethod(session, input);
  }

  @Put('payment-methods/:id')
  updatePaymentMethod(
    @CurrentSession() session: Session,
    @Param({ schema: idParamSchema }) { id }: { id: string },
    @Body({ schema: paymentMethodInputSchema }) input: PaymentMethodInput,
  ): Promise<{ id: string }> {
    return this.setup.updatePaymentMethod(session, id, input);
  }

  @Patch('payment-methods/:id')
  archivePaymentMethod(
    @CurrentSession() session: Session,
    @Param({ schema: idParamSchema }) { id }: { id: string },
    @Body({ schema: archiveSchema }) { archived }: { archived: boolean },
  ): Promise<{ id: string }> {
    return this.setup.archive(session, 'payment_methods', id, archived);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete('payment-methods/:id')
  deletePaymentMethod(
    @CurrentSession() session: Session,
    @Param({ schema: idParamSchema }) { id }: { id: string },
  ): Promise<void> {
    return this.setup.delete(session, 'payment_methods', id);
  }
}
