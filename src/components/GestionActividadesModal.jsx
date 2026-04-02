import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Edit2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIncidents } from '@/context/IncidentContext';
import { useToast } from '@/components/ui/use-toast';
import ActividadModal from '@/components/ActividadModal';

const GestionActividadesModal = ({ isOpen, onClose, tarea }) => {
    const { actividades, eliminarItem, fetchData } = useIncidents();
    const { toast } = useToast();

    const [showActividadModal, setShowActividadModal] = useState(false);
    const [editingActividad, setEditingActividad] = useState(null);

    const actividadesDeLaTarea = useMemo(() => {
        return actividades.filter(act => act.tarea_id === tarea.id);
    }, [actividades, tarea.id]);

    const handleCreate = () => {
        setEditingActividad(null);
        setShowActividadModal(true);
    };

    const handleEdit = (actividad) => {
        setEditingActividad(actividad);
        setShowActividadModal(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('¿Estás seguro de eliminar esta actividad?')) {
            try {
                await eliminarItem('actividades', id);
                toast({ title: 'Actividad eliminada' });
                fetchData();
            } catch (error) {
                toast({ title: 'Error al eliminar', description: error.message, variant: 'destructive' });
            }
        }
    };

    const onActividadSaved = () => {
        fetchData();
        setShowActividadModal(false);
    };

    if (!isOpen) return null;

    return (
        <>
            <AnimatePresence>
                <div className="fixed inset-0 z-[101] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        transition={{ duration: 0.3 }}
                        className="relative w-full max-w-3xl bg-white rounded-xl p-6 shadow-2xl max-h-[90vh] flex flex-col"
                    >
                        <div className="flex items-center justify-between mb-6 flex-shrink-0">
                            <div>
                                <h2 className="text-2xl font-bold gradient-text">Gestionar Actividades</h2>
                                <p className="text-gray-600">Tarea: {tarea.nombre}</p>
                            </div>
                            <Button onClick={onClose} variant="ghost" size="sm"><X className="w-4 h-4" /></Button>
                        </div>
                        
                        <div className="flex-grow overflow-y-auto pr-2">
                            <div className="space-y-3">
                                {actividadesDeLaTarea.map(act => (
                                    <div key={act.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                                        <div>
                                            <p className="font-semibold">{act.nombre}</p>
                                            <p className="text-sm text-gray-500">Responsable: {act.responsable?.nombre || 'N/A'} | Estado: {act.estado?.nombre || 'N/A'}</p>
                                        </div>
                                        <div className="flex items-center space-x-1">
                                            <Button variant="ghost" size="icon" onClick={() => handleEdit(act)}><Edit2 className="w-4 h-4" /></Button>
                                            <Button variant="ghost" size="icon" onClick={() => handleDelete(act.id)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                                        </div>
                                    </div>
                                ))}
                                {actividadesDeLaTarea.length === 0 && (
                                    <div className="text-center py-8 text-gray-500">No hay actividades para esta tarea.</div>
                                )}
                            </div>
                        </div>

                        <div className="flex justify-end space-x-2 pt-4 mt-4 border-t flex-shrink-0">
                            <Button type="button" variant="outline" onClick={onClose}>Cerrar</Button>
                            <Button onClick={handleCreate} className="bg-blue-600 hover:bg-blue-700 text-white"><Plus className="w-4 h-4 mr-2" />Crear Actividad</Button>
                        </div>
                    </motion.div>
                </div>
            </AnimatePresence>
            {showActividadModal && (
                <ActividadModal 
                    isOpen={showActividadModal} 
                    onClose={() => setShowActividadModal(false)} 
                    actividad={editingActividad} 
                    onActividadSaved={onActividadSaved}
                    tareaId={tarea.id}
                />
            )}
        </>
    );
};

export default GestionActividadesModal;