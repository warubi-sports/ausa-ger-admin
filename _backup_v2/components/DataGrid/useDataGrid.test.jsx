import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useDataGrid } from './useDataGrid'

// Mock the athlete queries module
vi.mock('../../lib/athleteQueries', () => ({
    useAthletes: vi.fn(),
    useUpdateAthlete: vi.fn()
}))

// Mock the column config
vi.mock('../../lib/columnConfig', () => ({
    COLUMNS: [
        { key: 'first_name', label: 'First Name', width: 120 },
        { key: 'last_name', label: 'Last Name', width: 120 },
        { key: 'sport', label: 'Sport', width: 100 },
        { key: 'status', label: 'Status', width: 100 },
    ],
    SAVED_VIEWS: {
        recruiting: { columns: ['first_name', 'last_name', 'sport'] },
        academic: { columns: ['first_name', 'last_name', 'status'] },
        all: { columns: null }
    },
    getColumnsForView: vi.fn((view) => {
        if (view === 'recruiting') {
            return [
                { key: 'first_name', label: 'First Name', width: 120 },
                { key: 'last_name', label: 'Last Name', width: 120 },
                { key: 'sport', label: 'Sport', width: 100 },
            ]
        }
        return []
    })
}))

// Mock useGridKeyboard since it's tested separately
vi.mock('./useGridKeyboard', () => ({
    useGridKeyboard: vi.fn()
}))

import { useAthletes, useUpdateAthlete } from '../../lib/athleteQueries'

describe('useDataGrid', () => {
    let queryClient

    const mockAthletes = [
        { id: '1', first_name: 'Adrian', last_name: 'Jansen', sport: 'Soccer' },
        { id: '2', first_name: 'Erik', last_name: 'Fehlow', sport: 'Soccer' },
        { id: '3', first_name: 'Kaim', last_name: 'Kaya', sport: 'Basketball' },
    ]

    const wrapper = ({ children }) => (
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
    )

    beforeEach(() => {
        queryClient = new QueryClient({
            defaultOptions: {
                queries: { retry: false },
                mutations: { retry: false }
            }
        })

        // Default mock implementations
        useAthletes.mockReturnValue({
            data: mockAthletes,
            isLoading: false,
            error: null,
            refetch: vi.fn()
        })

        useUpdateAthlete.mockReturnValue({
            mutateAsync: vi.fn().mockResolvedValue({})
        })

        // Clear localStorage mock
        window.localStorage.getItem.mockReturnValue(null)
        window.localStorage.setItem.mockClear()
    })

    afterEach(() => {
        vi.clearAllMocks()
    })

    const renderDataGridHook = (props = {}) => {
        return renderHook(() => useDataGrid({
            filters: {},
            onUpdate: vi.fn(),
            onSelectAthlete: vi.fn(),
            selectedForExport: [],
            onSelectionChange: vi.fn(),
            ...props
        }), { wrapper })
    }

    describe('Data loading', () => {
        it('returns athletes from query', () => {
            const { result } = renderDataGridHook()

            expect(result.current.athletes).toEqual(mockAthletes)
            expect(result.current.loading).toBe(false)
            expect(result.current.error).toBeNull()
        })

        it('passes filters to useAthletes', () => {
            const filters = { sport: 'Soccer', status: 'active' }
            renderDataGridHook({ filters })

            expect(useAthletes).toHaveBeenCalledWith(filters)
        })

        it('returns loading state', () => {
            useAthletes.mockReturnValue({
                data: [],
                isLoading: true,
                error: null,
                refetch: vi.fn()
            })

            const { result } = renderDataGridHook()

            expect(result.current.loading).toBe(true)
        })

        it('returns error state', () => {
            const error = new Error('Failed to fetch')
            useAthletes.mockReturnValue({
                data: [],
                isLoading: false,
                error,
                refetch: vi.fn()
            })

            const { result } = renderDataGridHook()

            expect(result.current.error).toBe(error)
        })
    })

    describe('Column visibility', () => {
        it('initializes with recruiting view columns', () => {
            const { result } = renderDataGridHook()

            expect(result.current.visibleColumns).toEqual(['first_name', 'last_name', 'sport'])
        })

        it('loads saved columns from localStorage', () => {
            window.localStorage.getItem.mockReturnValue(
                JSON.stringify(['first_name', 'status'])
            )

            const { result } = renderDataGridHook()

            expect(result.current.visibleColumns).toEqual(['first_name', 'status'])
        })

        it('toggles column visibility', () => {
            const { result } = renderDataGridHook()

            act(() => {
                result.current.toggleColumn('status')
            })

            expect(result.current.visibleColumns).toContain('status')
        })

        it('removes column when toggling visible column', () => {
            const { result } = renderDataGridHook()

            act(() => {
                result.current.toggleColumn('sport')
            })

            expect(result.current.visibleColumns).not.toContain('sport')
        })

        it('persists column visibility to localStorage', async () => {
            const { result } = renderDataGridHook()

            act(() => {
                result.current.toggleColumn('status')
            })

            await waitFor(() => {
                expect(window.localStorage.setItem).toHaveBeenCalledWith(
                    'dataGridColumns',
                    expect.any(String)
                )
            })
        })
    })

    describe('View switching', () => {
        it('changes view and updates columns', () => {
            const { result } = renderDataGridHook()

            act(() => {
                result.current.handleViewChange('academic')
            })

            expect(result.current.currentView).toBe('academic')
            expect(result.current.visibleColumns).toEqual(['first_name', 'last_name', 'status'])
        })
    })

    describe('Selection', () => {
        it('checks if athlete is selected', () => {
            const selectedForExport = [mockAthletes[0], mockAthletes[2]]
            const { result } = renderDataGridHook({ selectedForExport })

            expect(result.current.isSelected(mockAthletes[0])).toBe(true)
            expect(result.current.isSelected(mockAthletes[1])).toBe(false)
            expect(result.current.isSelected(mockAthletes[2])).toBe(true)
        })

        it('toggles athlete selection', () => {
            const onSelectionChange = vi.fn()
            const { result } = renderDataGridHook({
                selectedForExport: [mockAthletes[0]],
                onSelectionChange
            })

            act(() => {
                result.current.toggleSelection(mockAthletes[1])
            })

            expect(onSelectionChange).toHaveBeenCalledWith([
                mockAthletes[0],
                mockAthletes[1]
            ])
        })

        it('removes athlete from selection when toggling selected athlete', () => {
            const onSelectionChange = vi.fn()
            const { result } = renderDataGridHook({
                selectedForExport: [mockAthletes[0], mockAthletes[1]],
                onSelectionChange
            })

            act(() => {
                result.current.toggleSelection(mockAthletes[0])
            })

            expect(onSelectionChange).toHaveBeenCalledWith([mockAthletes[1]])
        })

        it('selects all athletes', () => {
            const onSelectionChange = vi.fn()
            const { result } = renderDataGridHook({
                selectedForExport: [],
                onSelectionChange
            })

            act(() => {
                result.current.toggleAll()
            })

            expect(onSelectionChange).toHaveBeenCalledWith(mockAthletes)
        })

        it('deselects all when all are selected', () => {
            const onSelectionChange = vi.fn()
            const { result } = renderDataGridHook({
                selectedForExport: mockAthletes,
                onSelectionChange
            })

            act(() => {
                result.current.toggleAll()
            })

            expect(onSelectionChange).toHaveBeenCalledWith([])
        })
    })

    describe('Updates', () => {
        it('calls mutation and onUpdate callback on success', async () => {
            const onUpdate = vi.fn()
            const mutateAsync = vi.fn().mockResolvedValue({})
            useUpdateAthlete.mockReturnValue({ mutateAsync })

            const { result } = renderDataGridHook({ onUpdate })

            await act(async () => {
                await result.current.handleUpdate('1', 'first_name', 'John')
            })

            expect(mutateAsync).toHaveBeenCalledWith({
                id: '1',
                updates: { first_name: 'John' }
            })

            expect(onUpdate).toHaveBeenCalledWith({
                athlete: mockAthletes[0],
                field: 'first_name',
                value: 'John',
                success: true
            })
        })

        it('calls onUpdate with error on failure', async () => {
            const onUpdate = vi.fn()
            const error = new Error('Update failed')
            const mutateAsync = vi.fn().mockRejectedValue(error)
            useUpdateAthlete.mockReturnValue({ mutateAsync })

            const { result } = renderDataGridHook({ onUpdate })

            await act(async () => {
                await result.current.handleUpdate('1', 'first_name', 'John')
            })

            expect(onUpdate).toHaveBeenCalledWith({
                athlete: mockAthletes[0],
                field: 'first_name',
                value: 'John',
                success: false,
                error
            })
        })
    })

    describe('Grid template columns', () => {
        it('generates correct CSS grid template', () => {
            const { result } = renderDataGridHook()

            // Should include sticky columns + visible columns
            expect(result.current.gridTemplateColumns).toContain('40px 50px 36px')
            expect(result.current.gridTemplateColumns).toContain('120px')
        })
    })

    describe('UI state', () => {
        it('manages editing cell state', () => {
            const { result } = renderDataGridHook()

            expect(result.current.editingCell).toBeNull()

            act(() => {
                result.current.setEditingCell({ athleteId: '1', columnKey: 'first_name' })
            })

            expect(result.current.editingCell).toEqual({
                athleteId: '1',
                columnKey: 'first_name'
            })
        })

        it('manages column picker visibility', () => {
            const { result } = renderDataGridHook()

            expect(result.current.showColumnPicker).toBe(false)

            act(() => {
                result.current.setShowColumnPicker(true)
            })

            expect(result.current.showColumnPicker).toBe(true)
        })

        it('manages selected row index', () => {
            const { result } = renderDataGridHook()

            expect(result.current.selectedRowIndex).toBe(-1)

            act(() => {
                result.current.setSelectedRowIndex(2)
            })

            expect(result.current.selectedRowIndex).toBe(2)
        })
    })
})
