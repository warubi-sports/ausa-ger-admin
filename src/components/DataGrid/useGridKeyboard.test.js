import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useGridKeyboard } from './useGridKeyboard'

describe('useGridKeyboard', () => {
    // Mock data
    const mockAthletes = [
        { id: '1', first_name: 'Adrian', last_name: 'Jansen' },
        { id: '2', first_name: 'Erik', last_name: 'Fehlow' },
        { id: '3', first_name: 'Kaim', last_name: 'Kaya' },
        { id: '4', first_name: 'William', last_name: 'Way' },
    ]

    const mockColumns = [
        { key: 'first_name', label: 'First Name' },
        { key: 'last_name', label: 'Last Name' },
        { key: 'sport', label: 'Sport' },
    ]

    // Mock functions
    let setEditingCell
    let setSelectedRowIndex
    let onSelectAthlete
    let mockRowVirtualizer

    beforeEach(() => {
        setEditingCell = vi.fn()
        setSelectedRowIndex = vi.fn()
        onSelectAthlete = vi.fn()
        mockRowVirtualizer = {
            scrollToIndex: vi.fn()
        }
    })

    afterEach(() => {
        vi.clearAllMocks()
    })

    const createKeyboardEvent = (key, options = {}) => {
        return new KeyboardEvent('keydown', { key, bubbles: true, ...options })
    }

    const renderKeyboardHook = (overrides = {}) => {
        return renderHook(() => useGridKeyboard({
            athletes: mockAthletes,
            columns: mockColumns,
            editingCell: null,
            setEditingCell,
            selectedRowIndex: 0,
            setSelectedRowIndex,
            rowVirtualizer: mockRowVirtualizer,
            onSelectAthlete,
            ...overrides
        }))
    }

    describe('Navigation mode (not editing)', () => {
        it('moves selection down with j key', () => {
            renderKeyboardHook({ selectedRowIndex: 0 })

            window.dispatchEvent(createKeyboardEvent('j'))

            expect(setSelectedRowIndex).toHaveBeenCalled()
            // Get the updater function and test it
            const updater = setSelectedRowIndex.mock.calls[0][0]
            expect(updater(0)).toBe(1)
        })

        it('moves selection down with ArrowDown key', () => {
            renderKeyboardHook({ selectedRowIndex: 1 })

            window.dispatchEvent(createKeyboardEvent('ArrowDown'))

            expect(setSelectedRowIndex).toHaveBeenCalled()
            const updater = setSelectedRowIndex.mock.calls[0][0]
            expect(updater(1)).toBe(2)
        })

        it('does not move past last row', () => {
            renderKeyboardHook({ selectedRowIndex: 3 })

            window.dispatchEvent(createKeyboardEvent('j'))

            const updater = setSelectedRowIndex.mock.calls[0][0]
            expect(updater(3)).toBe(3) // Should stay at last index
        })

        it('moves selection up with k key', () => {
            renderKeyboardHook({ selectedRowIndex: 2 })

            window.dispatchEvent(createKeyboardEvent('k'))

            expect(setSelectedRowIndex).toHaveBeenCalled()
            const updater = setSelectedRowIndex.mock.calls[0][0]
            expect(updater(2)).toBe(1)
        })

        it('moves selection up with ArrowUp key', () => {
            renderKeyboardHook({ selectedRowIndex: 2 })

            window.dispatchEvent(createKeyboardEvent('ArrowUp'))

            expect(setSelectedRowIndex).toHaveBeenCalled()
            const updater = setSelectedRowIndex.mock.calls[0][0]
            expect(updater(2)).toBe(1)
        })

        it('does not move past first row', () => {
            renderKeyboardHook({ selectedRowIndex: 0 })

            window.dispatchEvent(createKeyboardEvent('k'))

            const updater = setSelectedRowIndex.mock.calls[0][0]
            expect(updater(0)).toBe(0) // Should stay at first index
        })

        it('scrolls to row when navigating', () => {
            renderKeyboardHook({ selectedRowIndex: 0 })

            window.dispatchEvent(createKeyboardEvent('j'))

            // The updater function calls scrollToIndex - verify by executing it
            const updater = setSelectedRowIndex.mock.calls[0][0]
            updater(0) // Execute the callback
            expect(mockRowVirtualizer.scrollToIndex).toHaveBeenCalledWith(1, { align: 'auto' })
        })

        it('opens detail panel with Enter key', () => {
            renderKeyboardHook({ selectedRowIndex: 1 })

            window.dispatchEvent(createKeyboardEvent('Enter'))

            expect(onSelectAthlete).toHaveBeenCalledWith(mockAthletes[1])
        })

        it('does not open detail panel when no row selected', () => {
            renderKeyboardHook({ selectedRowIndex: -1 })

            window.dispatchEvent(createKeyboardEvent('Enter'))

            expect(onSelectAthlete).not.toHaveBeenCalled()
        })
    })

    describe('Editing mode', () => {
        it('cancels editing with Escape key', () => {
            renderKeyboardHook({
                editingCell: { athleteId: '1', columnKey: 'first_name' }
            })

            window.dispatchEvent(createKeyboardEvent('Escape'))

            expect(setEditingCell).toHaveBeenCalledWith(null)
        })

        it('moves to next cell with Tab key', () => {
            renderKeyboardHook({
                editingCell: { athleteId: '1', columnKey: 'first_name' }
            })

            window.dispatchEvent(createKeyboardEvent('Tab'))

            expect(setEditingCell).toHaveBeenCalledWith({
                athleteId: '1',
                columnKey: 'last_name'
            })
        })

        it('moves to previous cell with Shift+Tab', () => {
            renderKeyboardHook({
                editingCell: { athleteId: '1', columnKey: 'last_name' }
            })

            window.dispatchEvent(createKeyboardEvent('Tab', { shiftKey: true }))

            expect(setEditingCell).toHaveBeenCalledWith({
                athleteId: '1',
                columnKey: 'first_name'
            })
        })

        it('wraps to next row when Tab at last column', () => {
            renderKeyboardHook({
                editingCell: { athleteId: '1', columnKey: 'sport' }
            })

            window.dispatchEvent(createKeyboardEvent('Tab'))

            expect(setEditingCell).toHaveBeenCalledWith({
                athleteId: '2',
                columnKey: 'first_name'
            })
        })

        it('wraps to previous row when Shift+Tab at first column', () => {
            renderKeyboardHook({
                editingCell: { athleteId: '2', columnKey: 'first_name' }
            })

            window.dispatchEvent(createKeyboardEvent('Tab', { shiftKey: true }))

            expect(setEditingCell).toHaveBeenCalledWith({
                athleteId: '1',
                columnKey: 'sport'
            })
        })

        it('does not navigate with j/k while editing', () => {
            renderKeyboardHook({
                editingCell: { athleteId: '1', columnKey: 'first_name' }
            })

            window.dispatchEvent(createKeyboardEvent('j'))
            window.dispatchEvent(createKeyboardEvent('k'))

            expect(setSelectedRowIndex).not.toHaveBeenCalled()
        })
    })

    describe('Event cleanup', () => {
        it('removes event listener on unmount', () => {
            const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener')

            const { unmount } = renderKeyboardHook()
            unmount()

            expect(removeEventListenerSpy).toHaveBeenCalledWith(
                'keydown',
                expect.any(Function)
            )

            removeEventListenerSpy.mockRestore()
        })
    })
})
