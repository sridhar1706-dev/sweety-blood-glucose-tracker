import { Salad } from 'lucide-react'
import { aiApi } from '../api/ai'
import { AiQuestionPage } from '../components/ai/AiQuestionPage'

export function NutritionPage() {
  return <AiQuestionPage title="Nutrition guide" description="Explore balanced, general nutrition concepts with clear safety boundaries—never a diagnosis, cure, or personal meal prescription." icon={Salad} prompt="What would you like to learn about food and nutrition?" submit={aiApi.nutrition} suggestions={['What makes a generally balanced meal?', 'How can fibre fit into everyday meals?', 'What are practical ideas for planning regular meals?']} />
}
