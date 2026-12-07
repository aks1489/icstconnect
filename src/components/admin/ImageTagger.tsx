import { useState, useRef, useEffect } from 'react'
import { IconPlus as Plus, IconX as X, IconTag as Tag } from '@tabler/icons-react'

export interface ImageTag {
    id: string; // random local id
    x: number; // percentage 0-100
    y: number; // percentage 0-100
    label: string;
    description: string;
}

interface ImageTaggerProps {
    imageUrl: string;
    initialTags?: ImageTag[];
    onChange: (tags: ImageTag[]) => void;
}

export default function ImageTagger({ imageUrl, initialTags = [], onChange }: ImageTaggerProps) {
    const [tags, setTags] = useState<ImageTag[]>(initialTags);
    const [isAdding, setIsAdding] = useState(false);
    const [newTagPos, setNewTagPos] = useState<{ x: number, y: number } | null>(null);
    const [label, setLabel] = useState('');
    const [description, setDescription] = useState('');
    
    const containerRef = useRef<HTMLDivElement>(null);

    // Update parent when tags change
    useEffect(() => {
        onChange(tags);
    }, [tags]);

    const handleImageClick = (e: React.MouseEvent) => {
        if (!isAdding || !containerRef.current) return;

        const rect = containerRef.current.getBoundingClientRect();
        
        // Calculate percentages
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;

        setNewTagPos({ x, y });
        setLabel('');
        setDescription('');
    };

    const handleSaveTag = () => {
        if (!newTagPos || !label.trim()) return;

        const newTag: ImageTag = {
            id: Math.random().toString(36).substring(7),
            x: newTagPos.x,
            y: newTagPos.y,
            label: label.trim(),
            description: description.trim()
        };

        setTags([...tags, newTag]);
        setNewTagPos(null);
        setIsAdding(false);
    };

    const handleRemoveTag = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        setTags(tags.filter(t => t.id !== id));
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#0F172A]">Visual Tags</h3>
                <button
                    type="button"
                    onClick={() => { setIsAdding(!isAdding); setNewTagPos(null); }}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer ${
                        isAdding 
                        ? 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100' 
                        : 'bg-[#EFF6FF] text-[#2572AB] border border-[#BFDBFE] hover:bg-[#DBEAFE]'
                    }`}
                >
                    {isAdding ? <X size={14} /> : <Plus size={14} />}
                    {isAdding ? 'Cancel' : 'Add Tag Layer'}
                </button>
            </div>

            {isAdding && !newTagPos && (
                <div className="bg-[#EFF6FF] border border-[#BFDBFE] text-[#2572AB] text-xs p-3 rounded-lg flex items-center gap-2">
                    <Tag size={16} />
                    Click anywhere on the image below to place a tag.
                </div>
            )}

            {newTagPos && (
                <div className="bg-[#FFFFFF] p-4 rounded-xl border border-slate-200/90 shadow-xs space-y-3 relative">
                    <button 
                        type="button" 
                        onClick={() => setNewTagPos(null)}
                        className="absolute right-3 top-3 text-slate-400 hover:text-[#0F172A] cursor-pointer"
                    >
                        <X size={16} />
                    </button>
                    <h4 className="text-xs font-semibold text-[#0F172A] uppercase tracking-wider">New Tag Details</h4>
                    <div>
                        <label className="text-xs font-medium text-[#64748B] mb-1 block">Label (Short title)</label>
                        <input
                            autoFocus
                            type="text"
                            value={label}
                            onChange={e => setLabel(e.target.value)}
                            className="w-full text-sm border border-slate-200 bg-[#FFFFFF] text-[#0F172A] rounded-lg focus:ring-2 focus:ring-[#2572AB]/20 focus:border-[#2572AB] outline-none px-3 py-2"
                            placeholder="e.g. Science Lab"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-medium text-[#64748B] mb-1 block">Description</label>
                        <textarea
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            className="w-full text-sm border border-slate-200 bg-[#FFFFFF] text-[#0F172A] rounded-lg focus:ring-2 focus:ring-[#2572AB]/20 focus:border-[#2572AB] outline-none resize-none h-20 px-3 py-2"
                            placeholder="Brief description of this area..."
                        />
                    </div>
                    <button
                        type="button"
                        onClick={handleSaveTag}
                        disabled={!label.trim()}
                        className="w-full bg-[#2572AB] text-white rounded-lg py-2 text-sm font-semibold hover:bg-[#1E5E91] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                        Save Tag Layer
                    </button>
                </div>
            )}

            <div 
                ref={containerRef}
                className={`relative w-full rounded-xl overflow-hidden border-2 ${isAdding ? 'border-[#2572AB] cursor-crosshair' : 'border-slate-200'}`}
                onClick={handleImageClick}
                style={{ minHeight: '200px' }}
            >
                <img src={imageUrl} alt="Upload preview" className="w-full h-auto block select-none pointer-events-none" />
                
                {/* Render Tags */}
                {tags.map((tag) => (
                    <div 
                        key={tag.id}
                        className="absolute group flex flex-col items-center transform -translate-x-1/2 -translate-y-1/2"
                        style={{ left: `${tag.x}%`, top: `${tag.y}%` }}
                    >
                        <div className="relative z-10 w-4 h-4 bg-[#FFFFFF] border-2 border-[#2572AB] rounded-full shadow-md flex items-center justify-center">
                            <div className="w-1.5 h-1.5 bg-[#2572AB] rounded-full"></div>
                        </div>
                        
                        {/* Hover Edit/Delete Panel */}
                        <div className="absolute top-full mt-2 w-max max-w-[200px] bg-[#0F172A] border border-slate-800 text-white p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto shadow-lg z-20">
                            <div className="flex items-start justify-between gap-2 mb-1">
                                <span className="text-xs font-semibold">{tag.label}</span>
                                <button 
                                    onClick={(e) => handleRemoveTag(tag.id, e)}
                                    className="text-white/60 hover:text-red-400 transition-colors cursor-pointer"
                                >
                                    <X size={12} />
                                </button>
                            </div>
                            <p className="text-[10px] text-slate-300 leading-tight">{tag.description}</p>
                        </div>
                    </div>
                ))}

                {/* Render active new tag ghost */}
                {newTagPos && (
                    <div 
                        className="absolute w-4 h-4 bg-[#2572AB] border-2 border-white rounded-full shadow-md transform -translate-x-1/2 -translate-y-1/2"
                        style={{ left: `${newTagPos.x}%`, top: `${newTagPos.y}%` }}
                    />
                )}
            </div>
            
            {tags.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                    {tags.map(tag => (
                        <div key={tag.id} className="text-[10px] bg-[#FFFFFF] border border-slate-200 text-[#475569] px-2 py-1 rounded-md flex items-center gap-1 shadow-xs font-medium">
                            <Tag size={10} className="text-[#2572AB]" />
                            {tag.label}
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
