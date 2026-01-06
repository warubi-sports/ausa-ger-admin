
import React, { useState, useRef, useCallback } from 'react';
import { X, MessageSquarePlus, Send, Camera, Loader2, Bug, Lightbulb, Palette, Trash2, Check, Upload, Monitor } from 'lucide-react';
import { generateImprovementPlan } from './geminiService';
import html2canvas from 'html2canvas';
import { useAuth } from '../../lib/auth';
import { uploadScreenshot, createTicket } from '../../lib/feedbackService';

export const FeedbackModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
    const { user } = useAuth();
    const [title, setTitle] = useState('');
    const [feedback, setFeedback] = useState('');
    const [aiPlan, setAiPlan] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [screenshot, setScreenshot] = useState<string | null>(null);
    const [isCapturing, setIsCapturing] = useState(false);
    const [category, setCategory] = useState<'Bug' | 'Feature' | 'Design' | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    // Refs
    const modalRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Convert file to base64
    const fileToBase64 = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    };

    // Handle file selection (from input or drop)
    const handleFileSelect = useCallback(async (file: File) => {
        if (!file.type.startsWith('image/')) {
            alert('Please upload an image file (PNG, JPG, etc.)');
            return;
        }
        try {
            const base64 = await fileToBase64(file);
            setScreenshot(base64);
        } catch (err) {
            console.error('Failed to read file:', err);
        }
    }, []);

    // Drag and drop handlers
    const handleDragEnter = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    }, []);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFileSelect(files[0]);
        }
    }, [handleFileSelect]);

    // Handle file input change
    const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            handleFileSelect(files[0]);
        }
    };

    if (!isOpen) return null;

    const handleCaptureScreen = async () => {
        setIsCapturing(true);
        try {
            // Hide the modal temporarily so we don't capture it
            if (modalRef.current) modalRef.current.style.opacity = '0';
            
            // Wait a tick for render
            await new Promise(resolve => setTimeout(resolve, 100));

            const canvas = await html2canvas(document.body, {
                ignoreElements: (element) => element.id === 'feedback-modal-root' // Optional safety
            });
            const image = canvas.toDataURL('image/png');
            setScreenshot(image);

            // Restore modal
            if (modalRef.current) modalRef.current.style.opacity = '1';
        } catch (e) {
            console.error("Screenshot failed", e);
            if (modalRef.current) modalRef.current.style.opacity = '1';
        } finally {
            setIsCapturing(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            // 1. Upload screenshot if present
            let screenshotUrl = null;
            if (screenshot && user?.id) {
                try {
                    screenshotUrl = await uploadScreenshot(screenshot, user.id);
                } catch (err) {
                    console.warn('Screenshot upload failed, continuing without:', err);
                }
            }

            // 2. Append category to text and get AI analysis
            const fullFeedback = category ? `[Category: ${category}] ${feedback}` : feedback;
            const plan = await generateImprovementPlan(fullFeedback, screenshot || undefined);

            // 3. Create ticket in database
            const ticketTitle = title || feedback.slice(0, 60) + (feedback.length > 60 ? '...' : '');
            await createTicket({
                title: ticketTitle,
                description: feedback,
                category: category || 'Feature',
                screenshot_url: screenshotUrl,
                ai_analysis: plan,
                created_by: user?.id,
                created_by_email: user?.email
            });

            setAiPlan(plan);
        } catch (err) {
            console.error('Failed to create ticket:', err);
            // Still show AI plan if available, even if ticket creation failed
            setAiPlan('Feedback received but failed to save. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const reset = () => {
        setAiPlan(null);
        setTitle('');
        setFeedback('');
        setScreenshot(null);
        setCategory(null);
        onClose();
    };

    return (
        <div id="feedback-modal-root" className="feedback__backdrop animate-in fade-in duration-200">
            <div ref={modalRef} className="feedback transition-opacity duration-200 animate-in zoom-in-95">
                {/* Header */}
                <div className="feedback__header">
                    <h2 className="feedback__title">
                        <div className="feedback__title-icon">
                            <MessageSquarePlus size={18} />
                        </div>
                        Co-Design Feedback
                    </h2>
                    <button onClick={onClose} className="feedback__close">
                        <X size={20} />
                    </button>
                </div>

                {/* Body */}
                <div className="feedback__body">
                    {!aiPlan ? (
                        <form onSubmit={handleSubmit}>
                            <p className="feedback__desc">
                                Help us build the best scouting app. Capture a screenshot to give us visual context.
                            </p>

                            {/* Category Tags */}
                            <div className="feedback__categories">
                                {[
                                    { id: 'Bug', icon: <Bug size={14}/>, modifier: 'bug' },
                                    { id: 'Feature', icon: <Lightbulb size={14}/>, modifier: 'feature' },
                                    { id: 'Design', icon: <Palette size={14}/>, modifier: 'design' }
                                ].map((tag) => (
                                    <button
                                        key={tag.id}
                                        type="button"
                                        onClick={() => setCategory(tag.id as any)}
                                        className={`feedback__category feedback__category--${tag.modifier} ${category === tag.id ? 'feedback__category--active' : ''}`}
                                    >
                                        {tag.icon} {tag.id}
                                    </button>
                                ))}
                            </div>

                            {/* Screenshot Area - Drag & Drop + Upload + Capture */}
                            <div
                                className={`feedback__screenshot ${isDragging ? 'feedback__screenshot--dragging' : ''}`}
                                onDragEnter={handleDragEnter}
                                onDragLeave={handleDragLeave}
                                onDragOver={handleDragOver}
                                onDrop={handleDrop}
                            >
                                {/* Hidden file input */}
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFileInputChange}
                                    className="feedback__file-input"
                                />

                                {!screenshot ? (
                                    <div className="feedback__screenshot-empty">
                                        {isDragging ? (
                                            <div className="feedback__screenshot-drop">
                                                <Upload size={32} />
                                                <span>Drop image here</span>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="feedback__screenshot-main">
                                                    <button
                                                        type="button"
                                                        onClick={() => fileInputRef.current?.click()}
                                                        className="feedback__screenshot-upload-btn"
                                                    >
                                                        <Upload size={20} />
                                                        <span>Upload or drag image</span>
                                                    </button>
                                                </div>
                                                <div className="feedback__screenshot-divider">
                                                    <span>or</span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={handleCaptureScreen}
                                                    disabled={isCapturing}
                                                    className="feedback__screenshot-capture-btn"
                                                >
                                                    {isCapturing ? (
                                                        <Loader2 size={14} className="animate-spin" />
                                                    ) : (
                                                        <Monitor size={14} />
                                                    )}
                                                    <span>{isCapturing ? 'Capturing...' : 'Capture this page'}</span>
                                                </button>
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="feedback__screenshot-preview">
                                        <img src={screenshot} alt="Screenshot" />
                                        <div className="feedback__screenshot-actions">
                                            <div className="feedback__screenshot-badge">
                                                <Check size={10} strokeWidth={3} /> Attached
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setScreenshot(null)}
                                                className="feedback__screenshot-remove"
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <input
                                type="text"
                                className="feedback__title-input"
                                placeholder="Short title (optional - auto-generated if blank)"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                            />

                            <textarea
                                className="feedback__textarea"
                                placeholder="Describe what needs to change..."
                                value={feedback}
                                onChange={(e) => setFeedback(e.target.value)}
                                required
                            />

                            <div className="feedback__actions">
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="feedback__submit"
                                >
                                    {isSubmitting ? (
                                        <><Loader2 size={16} className="animate-spin"/> Analyzing...</>
                                    ) : (
                                        <><Send size={16} /> Submit Feedback</>
                                    )}
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="feedback__success animate-in fade-in zoom-in-95">
                            <div className="feedback__success-banner">
                                <div className="feedback__success-icon">
                                    <Check size={12} />
                                </div>
                                <div className="feedback__success-text">
                                    <div className="feedback__success-title">Feedback Received & Analyzed</div>
                                    <div className="feedback__success-desc">
                                        Our AI has reviewed your feedback {screenshot ? "and screenshot" : ""} and created a dev ticket.
                                    </div>
                                </div>
                            </div>
                            <div className="feedback__plan">
                                {aiPlan}
                            </div>
                            <button
                                onClick={reset}
                                className="feedback__done"
                            >
                                Close & Continue
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
