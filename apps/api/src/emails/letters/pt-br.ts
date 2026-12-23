import type { Letters } from './letters.js';

export const ptBR: Letters = {
  codes: {
    'sign-up': {
      subject: 'é o seu código da Hestia',
      title: 'Vamos acender a lareira',
      body: 'Digite este código para confirmar seu e-mail e criar sua conta.',
    },
    'sign-in': {
      subject: 'é o seu código para entrar',
      title: 'É você chegando?',
      body: 'Alguém digitou sua senha em um aparelho novo. Se foi você, use este código para entrar. Se não foi, troque sua senha: ela não é mais segredo.',
    },
    'password-reset': {
      subject: 'é o código da sua nova senha',
      title: 'Vamos criar outra senha',
      body: 'Digite este código para escolher uma senha nova. Se você não pediu, pode ignorar este e-mail.',
    },
    'change-email': {
      subject: 'é o código do seu novo e-mail',
      title: 'Confirme o novo endereço',
      body: 'Digite este código na Hestia para usar este e-mail na sua conta.',
    },
  },
  codeLasts: 'Vale por 10 minutos.',
  codeIsSecret: 'Nunca passe este código para ninguém.',
  alreadyRegistered: {
    subject: 'Você já tem uma conta na Hestia',
    title: 'Você já é de casa',
    body: 'Tentaram criar uma conta com este e-mail, mas ele já tem uma. Entre normalmente ou, se esqueceu a senha, peça uma nova.',
  },
  noAccount: {
    subject: 'Não há conta com este e-mail',
    title: 'Não achamos sua conta',
    body: 'Pediram uma senha nova para este e-mail, mas ele não tem conta na Hestia. Talvez você use outro endereço.',
  },
  notices: {
    'new-device': {
      subject: 'Entraram na sua conta em um aparelho novo',
      title: 'Aparelho novo na sua conta',
      body: 'Se foi você, está tudo certo.',
    },
    'password-changed': {
      subject: 'Sua senha foi trocada',
      title: 'Senha nova',
      body: 'Sua senha foi trocada e os outros aparelhos saíram da conta.',
    },
    'password-reset': {
      subject: 'Sua senha foi redefinida',
      title: 'Senha nova',
      body: 'Sua senha foi redefinida pelo e-mail. Todos os aparelhos saíram da conta e as passkeys foram removidas: crie outras nos ajustes.',
    },
    'second-factor-tries': {
      subject: 'Alguém está tentando entrar na sua conta',
      title: 'Sua senha pode ter vazado',
      body: 'Digitaram sua senha certa e vários códigos do autenticador. Ninguém passou por causa disso.',
    },
    'email-changed': {
      subject: 'O e-mail da sua conta mudou',
      title: 'Sua conta mudou de e-mail',
      body: 'A partir de agora, a conta usa outro endereço e este aqui não entra mais.',
    },
    'authenticator-on': {
      subject: 'Verificação em duas etapas ligada',
      title: 'Sua conta ficou mais segura',
      body: 'O aplicativo autenticador agora faz parte da sua entrada. Guarde bem os códigos de recuperação.',
    },
    'authenticator-off': {
      subject: 'Verificação em duas etapas desligada',
      title: 'O autenticador foi desligado',
      body: 'Sua conta voltou a pedir só a senha, com um código por e-mail em aparelhos novos.',
    },
    'recovery-code-used': {
      subject: 'Um código de recuperação foi usado',
      title: 'Usaram um código de recuperação',
      body: 'Esse código não vale mais. Se você perdeu o autenticador, configure outro nos ajustes.',
    },
    'recovery-codes-renewed': {
      subject: 'Seus códigos de recuperação mudaram',
      title: 'Códigos novos',
      body: 'Os códigos de recuperação antigos deixaram de valer.',
    },
    'passkey-added': {
      subject: 'Uma passkey foi criada na sua conta',
      title: 'Passkey nova',
      body: 'Agora dá para entrar na sua conta com ela, sem senha.',
    },
    'passkey-removed': {
      subject: 'Uma passkey foi removida da sua conta',
      title: 'Passkey removida',
      body: 'Ela não entra mais na sua conta.',
    },
    'account-deleted': {
      subject: 'Sua conta foi excluída',
      title: 'Até mais',
      body: 'Sua conta e todos os seus lançamentos foram apagados. Obrigado por ter passado por aqui.',
    },
  },
  device: (name) => `Aparelho: ${name}.`,
  resetPassword:
    'Se não foi você, redefina sua senha agora: isso tira todos os aparelhos e passkeys da conta.',
  answerUs: 'Se não foi você, responda a este e-mail agora mesmo.',
};
