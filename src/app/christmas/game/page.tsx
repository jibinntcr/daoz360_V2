import React from 'react';
import { SecretSantaApp } from '@/components/christmas/SecretSantaApp';

export default function ChristmasGamePage() {
  return <SecretSantaApp initialAuthTab="login" initialLoggedInView="games" />;
}
