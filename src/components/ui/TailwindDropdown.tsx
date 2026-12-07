import React, { useState, useRef, useEffect } from 'react'
import { IconChevronDown as ChevronDown, IconCheck as Check } from '@tabler/icons-react'

export interface DropdownOption<T = string | number> {
    label: string
    value: T
    icon?: React.ReactNode
}

interface TailwindDropdownProps<T = string | number> {
    options: DropdownOption<T>[]
    value: T
    onChange: (value: T) => void
    labelPrefix?: string
    placeholder?: string
    className?: string
    buttonClassName?: string
    menuAlignment?: 'left' | 'right'
}

export default function TailwindDropdown<T extends string | number>({
    options,
    value,
    onChange,
    labelPrefix,
    placeholder = 'Select option...',
    className = '',
    buttonClassName = '',
    menuAlignment = 'right'
}: TailwindDropdownProps<T>) {
    const [isOpen, setIsOpen] = useState(false)
    const dropdownRef = useRef<HTMLDivElement>(null)

    const selectedOption = options.find(opt => opt.value === value)

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    return (
        <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`
                    px-4 py-2.5 rounded-xl font-semibold text-sm transition-[background-color,border-color,box-shadow] duration-200 cursor-pointer
                    flex items-center justify-between gap-3 shadow-xs border focus:outline-none focus:ring-2 focus:ring-[#2572AB]/20
                    ${isOpen
                        ? 'bg-[#FFFFFF] border-[#2572AB] text-[#2572AB] shadow-sm ring-2 ring-[#2572AB]/20'
                        : 'bg-[#FFFFFF] hover:bg-[#F8FAFC] border-slate-200 text-[#0F172A]'
                    }
                    ${buttonClassName}
                `}
            >
                <span className="flex items-center gap-2 truncate">
                    {labelPrefix && <span className="font-medium text-[#64748B]">{labelPrefix}</span>}
                    {selectedOption?.icon}
                    <span className="font-semibold text-[#0F172A]">{selectedOption ? selectedOption.label : placeholder}</span>
                </span>
                <ChevronDown
                    size={16}
                    className={`text-slate-500 transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180 text-[#2572AB]' : ''}`}
                />
            </button>

            {isOpen && (
                <div
                    className={`
                        absolute ${menuAlignment === 'right' ? 'right-0' : 'left-0'} top-full mt-2
                        min-w-[180px] sm:w-full bg-[#FFFFFF] rounded-2xl shadow-[0_18px_40px_-14px_rgba(15,23,42,0.18)] border border-slate-200/90
                        z-50 py-1.5 overflow-hidden animate-in fade-in zoom-in-95 duration-150
                    `}
                >
                    <div className="max-h-60 overflow-y-auto space-y-0.5 px-1">
                        {options.map((option) => {
                            const isSelected = option.value === value
                            return (
                                <button
                                    key={String(option.value)}
                                    type="button"
                                    onClick={() => {
                                        onChange(option.value)
                                        setIsOpen(false)
                                    }}
                                    className={`
                                        w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-[background-color,color] duration-150 cursor-pointer
                                        flex items-center justify-between gap-3 text-left
                                        ${isSelected
                                            ? 'bg-[#EFF6FF] text-[#2572AB] font-semibold'
                                            : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'
                                        }
                                    `}
                                >
                                    <span className="flex items-center gap-2 truncate">
                                        {option.icon}
                                        <span>{option.label}</span>
                                    </span>
                                    {isSelected && (
                                        <Check size={16} className="text-[#2572AB] shrink-0" />
                                    )}
                                </button>
                            )
                        })}
                    </div>
                </div>
            )}
        </div>
    )
}
