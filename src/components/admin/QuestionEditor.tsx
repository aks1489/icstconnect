import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd'
import { IconPlus as Plus, IconTrash as Trash2, IconGripVertical as GripVertical, IconCircleCheck as CheckCircle2, IconCircle as Circle } from '@tabler/icons-react'
import type { TestQuestion } from '../../types'

interface QuestionEditorProps {
    questions: TestQuestion[];
    onChange: (questions: TestQuestion[]) => void;
}

export default function QuestionEditor({ questions, onChange }: QuestionEditorProps) {

    const handleDragEnd = (result: DropResult) => {
        if (!result.destination) return

        const items = Array.from(questions)
        const [reorderedItem] = items.splice(result.source.index, 1)
        items.splice(result.destination.index, 0, reorderedItem)

        // Update order_index for all items
        const updatedItems = items.map((item, index) => ({
            ...item,
            order_index: index + 1
        }))

        onChange(updatedItems)
    }

    // Helper to generate IDs (safe for non-secure contexts where crypto might be missing)
    const generateId = () => Math.random().toString(36).substring(2) + Date.now().toString(36)

    const addQuestion = () => {
        const newQuestion: TestQuestion = {
            id: generateId(),
            test_id: '',
            text: '',
            type: 'multiple-choice',
            order_index: questions.length + 1,
            marks: 1,
            options: Array(4).fill(null).map((_, i) => ({
                id: generateId(), // Unique ID for key
                question_id: '',
                text: '',
                is_correct: i === 0, // Default first option correct
                order_index: i + 1
            }))
        }
        onChange([...questions, newQuestion])
    }

    const removeQuestion = (index: number) => {
        const newQuestions = questions.filter((_, i) => i !== index)
        onChange(newQuestions)
    }

    const updateQuestion = (index: number, field: keyof TestQuestion, value: any) => {
        const newQuestions = [...questions]
        newQuestions[index] = { ...newQuestions[index], [field]: value }
        onChange(newQuestions)
    }

    const updateOption = (qIndex: number, oIndex: number, text: string) => {
        const newQuestions = [...questions]
        newQuestions[qIndex].options[oIndex].text = text
        onChange(newQuestions)
    }

    const setCorrectOption = (qIndex: number, oIndex: number) => {
        const newQuestions = [...questions]
        newQuestions[qIndex].options = newQuestions[qIndex].options.map((opt, i) => ({
            ...opt,
            is_correct: i === oIndex
        }))
        onChange(newQuestions)
    }

    return (
        <div className="space-y-8">
            <DragDropContext onDragEnd={handleDragEnd}>
                <Droppable droppableId="questions">
                    {(provided) => (
                        <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-6">
                            {questions.map((question, index) => (
                                <Draggable key={question.id} draggableId={question.id} index={index}>
                                    {(provided) => (
                                        <div
                                            ref={provided.innerRef}
                                            {...provided.draggableProps}
                                            className="bg-[#FFFFFF] rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden group hover:shadow-sm transition-shadow"
                                        >
                                            <div className="bg-[#F8FAFC] p-4 flex items-center gap-4 border-b border-slate-200/90">
                                                <div {...provided.dragHandleProps} className="text-slate-400 hover:text-[#2572AB] cursor-grab active:cursor-grabbing">
                                                    <GripVertical size={20} />
                                                </div>
                                                <div className="w-8 h-8 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#2572AB] flex items-center justify-center font-semibold text-sm tabular-nums">
                                                    {index + 1}
                                                </div>
                                                <input
                                                    type="text"
                                                    value={question.text}
                                                    onChange={(e) => updateQuestion(index, 'text', e.target.value)}
                                                    placeholder="Enter Question Text..."
                                                    className="flex-1 bg-transparent border-none focus:ring-0 text-[#0F172A] font-semibold placeholder:text-slate-400 outline-none"
                                                />
                                                <button
                                                    onClick={() => removeQuestion(index)}
                                                    className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors cursor-pointer"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>

                                            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {question.options.map((option, oIndex) => (
                                                    <div key={option.id} className="relative group/option">
                                                        <div className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-colors ${option.is_correct
                                                            ? 'border-emerald-500 bg-emerald-50'
                                                            : 'border-slate-200/80 focus-within:border-[#2572AB] hover:border-slate-300 bg-[#F8FAFC]'
                                                            }`}>
                                                            <button
                                                                onClick={() => setCorrectOption(index, oIndex)}
                                                                className={`shrink-0 transition-colors cursor-pointer ${option.is_correct ? 'text-emerald-600' : 'text-slate-300 hover:text-emerald-500'}`}
                                                                title="Mark as correct answer"
                                                            >
                                                                {option.is_correct ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                                                            </button>
                                                            <input
                                                                type="text"
                                                                value={option.text}
                                                                onChange={(e) => updateOption(index, oIndex, e.target.value)}
                                                                placeholder={`Option ${oIndex + 1}`}
                                                                className="flex-1 bg-transparent border-none focus:ring-0 text-[#0F172A] text-sm placeholder:text-slate-400 outline-none"
                                                            />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </Draggable>
                            ))}
                            {provided.placeholder}
                        </div>
                    )}
                </Droppable>
            </DragDropContext>

            <button
                onClick={addQuestion}
                className="w-full py-4 border-2 border-dashed border-slate-300 rounded-2xl text-[#64748B] font-semibold hover:border-[#2572AB] hover:text-[#2572AB] hover:bg-[#EFF6FF] transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
                <Plus size={20} /> Add New Question
            </button>
        </div>
    )
}
