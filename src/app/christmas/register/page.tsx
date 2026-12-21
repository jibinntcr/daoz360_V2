import React from 'react';
import { SecretSantaApp } from '@/components/christmas/SecretSantaApp';

export default function ChristmasRegisterPage() {
  return <SecretSantaApp initialAuthTab="register" initialLoggedInView="overview" />;
}
