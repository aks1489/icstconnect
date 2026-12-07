import GlobalCalendar from '../../components/calendar/GlobalCalendar'

export default function StudentCalendar() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-semibold text-[#0F172A]">My Schedule</h1>
                <p className="text-slate-500 mt-1 text-sm">View your classes and important dates.</p>
            </div>

            <GlobalCalendar />
        </div>
    )
}
