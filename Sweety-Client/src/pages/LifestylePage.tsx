import { HeartHandshake } from 'lucide-react'
import { aiApi } from '../api/ai'
import { AiQuestionPage } from '../components/ai/AiQuestionPage'

export function LifestylePage() {
  return <AiQuestionPage title="Lifestyle coach" description="Get supportive, non-judgmental education about sustainable routines for sleep, movement, stress, and consistent tracking." icon={HeartHandshake} prompt="What routine would you like help thinking through?" submit={aiApi.lifestyle} suggestions={['How can I build a more consistent sleep routine?', 'What are gentle ways to add movement to my day?', 'What can I learn about my recent tracking consistency?']} />
}
