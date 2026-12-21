import React from 'react';
import { SecretSantaApp } from '@/components/christmas/SecretSantaApp';

export default function ChristmasLoginPage() {
  return <SecretSantaApp initialAuthTab="login" initialLoggedInView="overview" />;
}
