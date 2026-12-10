import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { IconBook as Book, IconPlus as Plus, IconGripVertical as GripVertical, IconPencil as Pencil, IconTrash as Trash2, IconX as X, IconArrowLeft as ArrowLeft } from '@tabler/icons-react'
import { ThinkingOrb } from 'thinking-orbs'
import { supabase } from '../../lib/supabase'
import { isAdminSubdomain } from '../../utils/subdomain'
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd'
import type { DropResult } from '@hello-pangea/dnd'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { useToast } from '../../contexts/ToastContext'

interface Topic {
    id: number
    title: string
    description: string
    sort_order: number
}

interface Module {
    id: number
    title: string
    description: string
    sort_order: number
    topics: Topic[]
}

export default function CourseStructureEditor() {
    const { id } = useParams()
    const { showToast } = useToast()
    const [modules, setModules] = useState<Module[]>([])
    const [loading, setLoading] = useState(true)
    const [itemToDelete, setItemToDelete] = useState<{ type: 'module' | 'topic'; id: number; name: string } | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)
    const [courseName, setCourseName] = useState('')

    // Edit States
    const [editingModule, setEditingModule] = useState<Module | null>(null)
    const [showModuleModal, setShowModuleModal] = useState(false)
    const [pendingTopics, setPendingTopics] = useState<string[]>([''])

    const [activeModuleId, setActiveModuleId] = useState<number | null>(null)
    const [editingTopic, setEditingTopic] = useState<Topic | null>(null)

    const [isTopicModalOpen, setIsTopicModalOpen] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    // Form States (Implicitly handled via uncontrolled inputs in original, keeping consistent)

    useEffect(() => {
        if (id) {
            fetchStructure()
        }
    }, [id])

    const fetchStructure = async (isBackground = false) => {
        try {
            if (!isBackground) setLoading(true)
            // Fetch Course Details
            const { data: course } = await supabase
                .from('courses')
                .select('course_name')
                .eq('id', id)
                .single()

            if (course) setCourseName(course.course_name)

            // 1. Fetch Modules
            const { data: modulesData, error: modulesError } = await supabase
                .from('course_modules')
                .select('*')
                .eq('course_id', id)
                .order('sort_order', { ascending: true })

            if (modulesError) throw modulesError

            if (!modulesData || modulesData.length === 0) {
                setModules([])
                return
            }

            // 2. Fetch Topics for these modules
            const moduleIds = modulesData.map(m => m.id)
            const { data: topicsData, error: topicsError } = await supabase
                .from('course_topics')
                .select('*')
                .in('module_id', moduleIds)
                .order('sort_order', { ascending: true })

            if (topicsError) throw topicsError

            // 3. Merge Topics into Modules
            const sortedModules = modulesData.map(m => ({
                ...m,
                topics: topicsData?.filter(t => t.module_id === m.id) || []
            }))

            setModules(sortedModules)
        } catch (error) {
            console.error('Error fetching structure:', error)
        } finally {
            setLoading(false)
        }
    }

    // --- Module Handlers ---

    const handleSaveModule = async (e: React.FormEvent) => {
        e.preventDefault()
        const formData = new FormData(e.target as HTMLFormElement)
        const title = formData.get('title') as string
        const description = formData.get('description') as string

        try {
            setIsSaving(true)
            if (editingModule) {
                const { data: updatedMod, error: modUpdateErr } = await supabase
                    .from('course_modules')
                    .update({ title, description })
                    .eq('id', editingModule.id)
                    .select('id')
                if (modUpdateErr) throw modUpdateErr
                if (!updatedMod || updatedMod.length === 0) {
                    throw new Error('Could not update module (check RLS policy)')
                }
            } else {
                // 1. Insert Module
                const { data: newModuleData, error: moduleError } = await supabase
                    .from('course_modules')
                    .insert({
                        course_id: id,
                        title,
                        description,
                        sort_order: modules.length
                    })
                    .select()
                    .single()

                if (moduleError) throw moduleError

                // 2. Insert Topics if any
                const validTopics = pendingTopics
                    .map(t => t.trim())
                    .filter(t => t.length > 0)

                if (validTopics.length > 0 && newModuleData) {
                    const topicsToInsert = validTopics.map((topicTitle, index) => ({
                        module_id: newModuleData.id,
                        title: topicTitle,
                        description: '', // Default empty description for quick add
                        sort_order: index
                    }))

                    const { error: topicsError } = await supabase
                        .from('course_topics')
                        .insert(topicsToInsert)

                    if (topicsError) {
                        console.error('Error adding topics:', topicsError)
                        showToast('Module created but failed to save some topics.', 'warning')
                    }
                }
            }
            showToast('Module saved successfully!', 'success')
            setShowModuleModal(false)
            setEditingModule(null)
            fetchStructure(true)
        } catch (error) {
            console.error('Error saving module:', error)
            showToast('Failed to save module', 'error')
        } finally {
            setIsSaving(false)
        }
    }

    const handleTopicInputChange = (index: number, value: string) => {
        const newTopics = [...pendingTopics]
        newTopics[index] = value
        setPendingTopics(newTopics)
    }

    const handleTopicInputFocus = (index: number) => {
        // If focusing the last input, add a new one
        if (index === pendingTopics.length - 1) {
            setPendingTopics([...pendingTopics, ''])
        }
    }

    const executeDeleteItem = async () => {
        if (!itemToDelete) return
        try {
            setIsDeleting(true)
            if (itemToDelete.type === 'module') {
                const { data: deletedRows, error } = await supabase
                    .from('course_modules')
                    .delete()
                    .eq('id', itemToDelete.id)
                    .select('id')
                if (error) throw error
                if (!deletedRows || deletedRows.length === 0) {
                    throw new Error('Could not delete module (check RLS policy)')
                }
                showToast(`Module "${itemToDelete.name}" deleted successfully`, 'success')
            } else {
                const { data: deletedRows, error } = await supabase
                    .from('course_topics')
                    .delete()
                    .eq('id', itemToDelete.id)
                    .select('id')
                if (error) throw error
                if (!deletedRows || deletedRows.length === 0) {
                    throw new Error('Could not delete topic (check RLS policy)')
                }
                showToast(`Topic "${itemToDelete.name}" deleted successfully`, 'success')
            }
            setItemToDelete(null)
            fetchStructure(true)
        } catch (error: any) {
            console.error('Error deleting item:', error)
            showToast(error?.message || 'Failed to delete item', 'error')
        } finally {
            setIsDeleting(false)
        }
    }

    // --- Topic Handlers ---

    const handleSaveTopic = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!activeModuleId) return

        const formData = new FormData(e.target as HTMLFormElement)
        const title = formData.get('title') as string
        const description = formData.get('description') as string

        try {
            setIsSaving(true)
            const currentModule = modules.find(m => m.id === activeModuleId)
            const currentTopicsCount = currentModule?.topics.length || 0

            if (editingTopic) {
                const { data: updatedTopic, error: topicUpdateErr } = await supabase
                    .from('course_topics')
                    .update({ title, description })
                    .eq('id', editingTopic.id)
                    .select('id')
                if (topicUpdateErr) throw topicUpdateErr
                if (!updatedTopic || updatedTopic.length === 0) {
                    throw new Error('Could not update topic (check RLS policy)')
                }
            } else {
                const { error: topicInsertErr } = await supabase
                    .from('course_topics')
                    .insert({
                        module_id: activeModuleId,
                        title,
                        description,
                        sort_order: currentTopicsCount
                    })
                if (topicInsertErr) throw topicInsertErr
            }
            showToast('Topic saved successfully!', 'success')
            setIsTopicModalOpen(false)
            setEditingTopic(null)
            fetchStructure(true)
        } catch (error: any) {
            console.error('Error saving topic:', error)
            showToast(error?.message || 'Failed to save topic', 'error')
        } finally {
            setIsSaving(false)
        }
    }

    const handleDragEnd = async (result: DropResult) => {
        const { destination, source, type } = result

        if (!destination) return
        if (destination.droppableId === source.droppableId && destination.index === source.index) return

        if (type === 'module') {
            const newModules = Array.from(modules)
            const [removed] = newModules.splice(source.index, 1)
            newModules.splice(destination.index, 0, removed)

            setModules(newModules)

            try {
                const upsertData = newModules.map((m, index) => ({
                    id: m.id,
                    course_id: Number(id),
                    title: m.title,
                    description: m.description,
                    sort_order: index
                }))

                const { error } = await supabase
                    .from('course_modules')
                    .upsert(upsertData, { onConflict: 'id' })

                if (error) throw error
            } catch (error) {
                console.error('Error reordering modules:', error)
                showToast('Failed to save module order', 'error')
                fetchStructure(true)
            }
        } else if (type === 'topic') {
            const newModules = [...modules]
            const sourceModuleIndex = newModules.findIndex(m => m.id.toString() === source.droppableId)
            const destModuleIndex = newModules.findIndex(m => m.id.toString() === destination.droppableId)

            const sourceModule = newModules[sourceModuleIndex]
            const destModule = newModules[destModuleIndex]

            // Copy topics arrays
            const sourceTopics = [...sourceModule.topics]
            const destTopics = sourceModuleIndex === destModuleIndex ? sourceTopics : [...destModule.topics]

            // Move topic
            const [movedTopic] = sourceTopics.splice(source.index, 1)
            destTopics.splice(destination.index, 0, movedTopic)

            // Update state
            newModules[sourceModuleIndex] = { ...sourceModule, topics: sourceTopics }
            if (sourceModuleIndex !== destModuleIndex) {
                newModules[destModuleIndex] = { ...destModule, topics: destTopics }
            }

            setModules(newModules)

            // Persist to DB
            try {
                // We need to update topics in the destination module (new sort orders + potentially new module_id)
                // And if different module, update source module topics (new sort orders)

                const updates: any[] = []

                // Prepare updates for destination module topics
                destTopics.forEach((t, index) => {
                    updates.push({
                        id: t.id,
                        module_id: destModule.id, // Ensure correct module_id
                        title: t.title, // upsert needs required fields usually, or we use update match? 
                        // Supabase upsert requires all NOT NULL columns if it's inserting, but here rows exist. 
                        // Ideally we just update. But batch update in Supabase JS is ID-based upsert.
                        // We must include all non-default fields that might be required? 
                        // In our schema: module_id, title are NOT NULL.
                        description: t.description,
                        sort_order: index
                    })
                })

                // If source is different, also update source module topics to close gaps
                if (sourceModuleIndex !== destModuleIndex) {
                    sourceTopics.forEach((t, index) => {
                        updates.push({
                            id: t.id,
                            module_id: sourceModule.id,
                            title: t.title,
                            description: t.description,
                            sort_order: index
                        })
                    })
                }

                const { error } = await supabase
                    .from('course_topics')
                    .upsert(updates, { onConflict: 'id' })

                if (error) throw error
            } catch (error) {
                console.error('Error reordering topics:', error)
                showToast('Failed to save topic order', 'error')
                fetchStructure(true)
            }
        }
    }

    const initiateEditModule = (module: Module) => {
        setEditingModule(module)
        setShowModuleModal(true)
    }

    const initiateEditTopic = (moduleId: number, topic: Topic) => {
        setActiveModuleId(moduleId)
        setEditingTopic(topic)
        setIsTopicModalOpen(true)
    }

    if (loading) return (
        <div className="max-w-5xl mx-auto p-12 flex flex-col items-center justify-center gap-3 bg-[#FFFFFF] border border-slate-200/90 rounded-2xl">
            <ThinkingOrb state="working" size={32} theme="light" color="#2572AB" />
            <p className="text-sm font-medium text-[#475569]">Loading course structure...</p>
        </div>
    )

    return (
        <div className="max-w-5xl mx-auto p-6 md:pb-20">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <Link to={isAdminSubdomain() ? '/courses' : '/admin/courses'} className="text-[#475569] hover:text-[#0F172A] flex items-center gap-2 mb-2 transition-colors">
                        <ArrowLeft size={16} />
                        Back to Courses
                    </Link>
                    <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">
                        {courseName ? `${courseName} - Structure` : 'Course Structure'}
                    </h1>
                    <p className="text-[#475569] text-sm mt-1">Drag and drop modules and topics to reorder</p>
                </div>
            </div>

            <DragDropContext onDragEnd={handleDragEnd}>
                <Droppable droppableId="modules" type="module">
                    {(provided) => (
                        <div
                            {...provided.droppableProps}
                            ref={provided.innerRef}
                            className="space-y-6"
                        >
                            {modules.length === 0 ? (
                                <div className="text-center py-16 bg-[#FFFFFF] rounded-2xl border border-dashed border-slate-200/90">
                                    <div className="w-16 h-16 bg-[#F8FAFC] border border-slate-200/90 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                                        <Book className="text-2xl" size={32} />
                                    </div>
                                    <h3 className="text-lg font-semibold text-[#0F172A] mb-2">Structure is empty</h3>
                                    <p className="text-[#475569] mb-6 max-w-sm mx-auto">Start by creating your first module to organize topics.</p>
                                    <button
                                        onClick={() => {
                                            setEditingModule(null)
                                            setPendingTopics([''])
                                            setShowModuleModal(true)
                                        }}
                                        className="text-[#2572AB] font-semibold hover:text-[#1E5E91] transition-colors cursor-pointer"
                                    >
                                        Create First Module &rarr;
                                    </button>
                                </div>
                            ) : (
                                modules.map((module, index) => (
                                    <Draggable key={module.id} draggableId={module.id.toString()} index={index}>
                                        {(provided, snapshot) => (
                                            <div
                                                ref={provided.innerRef}
                                                {...provided.draggableProps}
                                                className={`bg-[#FFFFFF] rounded-2xl border border-slate-200/90 overflow-hidden transition-[border-color,box-shadow] duration-200 ${snapshot.isDragging ? 'shadow-2xl ring-2 ring-[#2572AB] rotate-1 z-50' : 'shadow-sm hover:shadow-md'}`}
                                            >
                                                <div className="p-4 bg-[#F8FAFC] border-b border-slate-200/90 flex items-center justify-between gap-4">
                                                    <div className="flex items-center gap-3 flex-1">
                                                        <div
                                                            {...provided.dragHandleProps}
                                                            className="w-8 h-8 rounded-lg bg-[#FFFFFF] border border-slate-200/90 flex items-center justify-center text-slate-400 cursor-grab active:cursor-grabbing hover:text-[#2572AB] hover:border-[#BFDBFE]/90 transition-colors"
                                                        >
                                                            <GripVertical size={18} />
                                                        </div>
                                                        <div>
                                                            <h3 className="font-semibold text-[#0F172A]">{module.title}</h3>
                                                            {module.description && <p className="text-xs text-[#475569] mt-0.5">{module.description}</p>}
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            onClick={() => initiateEditModule(module)}
                                                            className="w-8 h-8 rounded-lg text-slate-400 hover:text-[#2572AB] hover:bg-[#EFF6FF] transition-colors flex items-center justify-center cursor-pointer"
                                                            title="Edit Module"
                                                        >
                                                            <Pencil size={16} />
                                                        </button>
                                                        <button
                                                            onClick={() => setItemToDelete({ type: 'module', id: module.id, name: module.title })}
                                                            className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors flex items-center justify-center cursor-pointer"
                                                            title="Delete Module"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                </div>

                                                <div className="p-4">
                                                    {/* Topics List */}
                                                    <Droppable droppableId={module.id.toString()} type="topic">
                                                        {(provided, snapshot) => (
                                                            <div
                                                                ref={provided.innerRef}
                                                                {...provided.droppableProps}
                                                                className={`space-y-2 pl-11 min-h-[10px] ${snapshot.isDraggingOver ? 'bg-[#EFF6FF]/60 rounded-lg transition-colors ring-2 ring-[#BFDBFE] ring-dashed' : ''}`}
                                                            >
                                                                {module.topics && module.topics.length > 0 ? (
                                                                    module.topics.map((topic, tIndex) => (
                                                                        <Draggable key={topic.id} draggableId={`topic-${topic.id}`} index={tIndex}>
                                                                            {(provided, snapshot) => (
                                                                                <div
                                                                                    ref={provided.innerRef}
                                                                                    {...provided.draggableProps}
                                                                                    {...provided.dragHandleProps}
                                                                                    className={`flex items-center justify-between p-3 bg-[#F8FAFC] rounded-xl border border-dashed border-slate-200/90 hover:border-[#BFDBFE] hover:bg-[#EFF6FF]/50 transition-colors group ${snapshot.isDragging ? 'shadow-lg ring-2 ring-[#2572AB] bg-[#FFFFFF] z-50' : ''}`}
                                                                                >
                                                                                    <div className="flex items-center gap-3">
                                                                                        <div className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs font-medium tabular-nums cursor-grab active:cursor-grabbing ${snapshot.isDragging ? 'bg-[#EFF6FF] text-[#2572AB] border-[#BFDBFE]/90' : 'bg-[#FFFFFF] border-slate-200/90 text-[#475569]'}`}>
                                                                                            {snapshot.isDragging ? <GripVertical size={14} /> : (tIndex + 1)}
                                                                                        </div>
                                                                                        <span className="text-sm font-medium text-[#0F172A] group-hover:text-[#2572AB] transition-colors">{topic.title}</span>
                                                                                    </div>
                                                                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                                        <button
                                                                                            onClick={() => initiateEditTopic(module.id, topic)}
                                                                                            className="p-1.5 rounded text-slate-400 hover:text-[#2572AB] cursor-pointer"
                                                                                        >
                                                                                            <Pencil size={14} />
                                                                                        </button>
                                                                                        <button
                                                                                            onClick={() => setItemToDelete({ type: 'topic', id: topic.id, name: topic.title })}
                                                                                            className="p-1.5 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                                                                                        >
                                                                                            <X size={14} />
                                                                                        </button>
                                                                                    </div>
                                                                                </div>
                                                                            )}
                                                                        </Draggable>
                                                                    ))
                                                                ) : (
                                                                    <div className="text-sm text-slate-500 py-2">No topics yet. Drag one here or add new.</div>
                                                                )}
                                                                {provided.placeholder}

                                                                <button
                                                                    onClick={() => {
                                                                        setEditingTopic(null)
                                                                        setActiveModuleId(module.id)
                                                                        setIsTopicModalOpen(true)
                                                                    }}
                                                                    className="mt-2 text-xs font-semibold text-[#2572AB] hover:text-[#1E5E91] flex items-center gap-1 py-1 px-2 rounded hover:bg-[#EFF6FF] w-fit transition-colors cursor-pointer"
                                                                >
                                                                    <Plus size={14} />
                                                                    Add Topic
                                                                </button>
                                                            </div>
                                                        )}
                                                    </Droppable>
                                                </div>
                                            </div>
                                        )}
                                    </Draggable>
                                ))
                            )}
                            {provided.placeholder}
                        </div>
                    )}
                </Droppable>
            </DragDropContext>

            {/* Module Modal */}
            {showModuleModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => !isSaving && setShowModuleModal(false)}></div>
                    <div className="relative w-full max-w-md bg-[#FFFFFF] border border-slate-200/90 max-h-[90vh] flex flex-col rounded-2xl shadow-xl overflow-hidden pt-6 pb-2 px-6">
                        <h2 className="text-xl font-semibold text-[#0F172A] mb-4 shrink-0">{editingModule ? 'Edit Module' : 'New Module'}</h2>
                        <form onSubmit={handleSaveModule} className="space-y-4 flex flex-col min-h-0 overflow-y-auto pr-2 pb-4">
                            <div className="shrink-0">
                                <label className="block text-sm font-medium text-[#0F172A] mb-1">Module Title</label>
                                <input name="title" disabled={isSaving} required defaultValue={editingModule?.title} className="w-full px-4 py-2 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 disabled:opacity-50 disabled:bg-[#F8FAFC]" placeholder="e.g. Introduction to React" />
                            </div>
                            <div className="shrink-0">
                                <label className="block text-sm font-medium text-[#0F172A] mb-1">Description (Optional)</label>
                                <textarea name="description" disabled={isSaving} rows={2} defaultValue={editingModule?.description} className="w-full px-4 py-2 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 disabled:opacity-50 disabled:bg-[#F8FAFC]" placeholder="Brief overview..." />
                            </div>

                            {/* Topics Section - Only visible when creating a NEW module */}
                            {!editingModule && (
                                <div className="space-y-2">
                                    <label className="block text-sm font-medium text-[#0F172A]">Topics</label>
                                    <div className="space-y-2">
                                        {pendingTopics.map((topic, index) => (
                                            <input
                                                key={index}
                                                value={topic}
                                                disabled={isSaving}
                                                onChange={(e) => handleTopicInputChange(index, e.target.value)}
                                                onClick={() => handleTopicInputFocus(index)}
                                                onFocus={() => handleTopicInputFocus(index)}
                                                className="w-full px-4 py-2 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 text-sm disabled:opacity-50 disabled:bg-[#F8FAFC]"
                                                placeholder={`Topic ${index + 1}`}
                                            />
                                        ))}
                                    </div>
                                    <p className="text-xs text-slate-500">Click the last field to add a new topic.</p>
                                </div>
                            )}

                            <div className="flex justify-end gap-3 pt-4 shrink-0 mt-auto">
                                <button type="button" disabled={isSaving} onClick={() => setShowModuleModal(false)} className="px-4 py-2 text-[#475569] border border-slate-200/90 hover:bg-[#F8FAFC] rounded-xl disabled:opacity-50 transition-colors cursor-pointer">Cancel</button>
                                <button type="submit" disabled={isSaving} className="px-4 py-2 bg-[#2572AB] text-white rounded-xl hover:bg-[#1E5E91] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors font-medium cursor-pointer">
                                    {isSaving ? (
                                        <>
                                            <ThinkingOrb state="working" size={20} theme="light" color="#FFFFFF" />
                                            Saving...
                                        </>
                                    ) : (
                                        'Save Module'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Topic Modal */}
            {isTopicModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => !isSaving && setIsTopicModalOpen(false)}></div>
                    <div className="relative w-full max-w-md bg-[#FFFFFF] border border-slate-200/90 rounded-2xl shadow-xl overflow-hidden p-6">
                        <h2 className="text-xl font-semibold text-[#0F172A] mb-4">{editingTopic ? 'Edit Topic' : 'New Topic'}</h2>
                        <form onSubmit={handleSaveTopic} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-[#0F172A] mb-1">Topic Title</label>
                                <input name="title" disabled={isSaving} required defaultValue={editingTopic?.title} className="w-full px-4 py-2 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 disabled:opacity-50 disabled:bg-[#F8FAFC]" placeholder="e.g. Components & Props" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[#0F172A] mb-1">Description (Optional)</label>
                                <textarea name="description" disabled={isSaving} rows={3} defaultValue={editingTopic?.description} className="w-full px-4 py-2 rounded-xl border border-slate-200/90 bg-[#FFFFFF] text-[#0F172A] outline-none focus:border-[#2572AB] focus:ring-2 focus:ring-[#2572AB]/20 disabled:opacity-50 disabled:bg-[#F8FAFC]" placeholder="What will be covered?" />
                            </div>
                            <div className="flex justify-end gap-3 pt-4">
                                <button type="button" disabled={isSaving} onClick={() => setIsTopicModalOpen(false)} className="px-4 py-2 text-[#475569] border border-slate-200/90 hover:bg-[#F8FAFC] rounded-xl disabled:opacity-50 transition-colors cursor-pointer">Cancel</button>
                                <button type="submit" disabled={isSaving} className="px-4 py-2 bg-[#2572AB] text-white rounded-xl hover:bg-[#1E5E91] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors font-medium cursor-pointer">
                                    {isSaving ? (
                                        <>
                                            <ThinkingOrb state="working" size={20} theme="light" color="#FFFFFF" />
                                            Saving...
                                        </>
                                    ) : (
                                        'Save Topic'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {/* Floating Add Module Button */}
            <button
                onClick={() => {
                    setEditingModule(null)
                    setPendingTopics([''])
                    setShowModuleModal(true)
                }}
                className="fixed bottom-8 right-8 w-14 h-14 bg-[#0F172A] text-white rounded-full flex items-center justify-center shadow-lg hover:bg-[#2572AB] transition-colors z-[40] cursor-pointer"
                title="Add New Module"
            >
                <Plus size={28} />
            </button>

            <ConfirmDialog
                open={!!itemToDelete}
                onOpenChange={(open) => !open && setItemToDelete(null)}
                title={itemToDelete?.type === 'module' ? "Delete Course Module" : "Delete Course Topic"}
                description={
                    itemToDelete?.type === 'module'
                        ? `Are you sure you want to permanently delete "${itemToDelete?.name}"? All topics within this module will also be deleted. This action cannot be undone.`
                        : `Are you sure you want to delete topic "${itemToDelete?.name}"? This action cannot be undone.`
                }
                confirmLabel={itemToDelete?.type === 'module' ? "Delete Module" : "Delete Topic"}
                cancelLabel="Cancel"
                variant="danger"
                isLoading={isDeleting}
                onConfirm={executeDeleteItem}
            />
        </div>
    )
}
