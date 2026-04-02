import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIncidents } from '@/context/IncidentContext';
import { useToast } from '@/components/ui/use-toast';

const NuevaTareaModal = ({ isOpen, onClose, incidenteId, onTaskCreated }) => {
  const { recursos, estadosTarea, agregarTarea, etapas, incidentes } = useIncidents();
  const { toast } = useToast();
  
  const incidente = incidentes.find(i => i.id === incidenteId);

  const [formData, setFormData] = useState({
    nombre: '',
    detalle: '',
    responsable_id: '',
    estado_tarea_id: '',
    etapa_id: '',
    fecha_inicio: new Date().toISOString().slice(0, 16),
    fecha_termino: '',
  });

  const sortedRecursos = useMemo(() => [...recursos].sort((a, b) => a.nombre.localeCompare(b.nombre)), [recursos]);
  const sortedEstadosTarea = useMemo(() => [...estadosTarea].sort((a, b) => a.nombre.localeCompare(b.nombre)), [estadosTarea]);

  useEffect(() => {
    if (isOpen && sortedEstadosTarea.length > 0) {
      const estadoNueva = sortedEstadosTarea.find(e => e.nombre === 'Nueva');
      const currentEtapa = etapas.find(e => e.id === incidente?.etapa_id);
      const nextEtapa = etapas.find(e => e.orden === (currentEtapa?.orden || 0) + 1);
      
      setFormData(prev => ({ 
        ...prev, 
        estado_tarea_id: estadoNueva?.id || '',
        etapa_id: nextEtapa?.id || '',
      }));
    }
  }, [isOpen, sortedEstadosTarea, etapas, incidente]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.nombre || !formData.responsable_id || !formData.estado_tarea_id) {
      toast({
        title: "Error",
        description: "Nombre, responsable y estado son campos obligatorios.",
        variant: "destructive"
      });
      return;
    }
    
    try {
      const dataToSave = {
        ...formData,
        incidente_id: incidenteId,
        fecha_termino: formData.fecha_termino || null,
      };
      
      await agregarTarea(dataToSave);
      toast({
        title: "Tarea Creada",
        description: `La tarea "${dataToSave.nombre}" ha sido creada.`,
      });

      onClose();
      onTaskCreated();
    } catch (error) {
      console.error("Error creating task:", error);
      toast({
        title: "Error",
        description: "Ocurrió un error al crear la tarea: " + error.message,
        variant: "destructive"
      });
    }
  };

  if (!isOpen) return null;

  return (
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
          className="relative w-full max-w-2xl bg-white rounded-xl p-6 shadow-2xl"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold gradient-text">Crear Nueva Tarea</h2>
            <Button onClick={onClose} variant="ghost" size="sm"><X className="w-4 h-4" /></Button>
          </div>
          <p className="text-gray-600 mb-6">Debes crear una tarea para avanzar a la siguiente etapa.</p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Tarea *</label>
              <input
                type="text"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Detalle</label>
              <textarea
                rows={3}
                value={formData.detalle}
                onChange={(e) => setFormData({ ...formData, detalle: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Responsable *</label>
                <select
                  value={formData.responsable_id}
                  onChange={(e) => setFormData({ ...formData, responsable_id: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
                  required
                >
                  <option value="">Seleccionar Recurso</option>
                  {sortedRecursos.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Estado Tarea *</label>
                <select
                  value={formData.estado_tarea_id}
                  onChange={(e) => setFormData({ ...formData, estado_tarea_id: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
                  required
                >
                  <option value="">Seleccionar Estado</option>
                  {sortedEstadosTarea.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Inicio</label>
                <input
                  type="datetime-local"
                  value={formData.fecha_inicio}
                  onChange={(e) => setFormData({ ...formData, fecha_inicio: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Término</label>
                <input
                  type="datetime-local"
                  value={formData.fecha_termino}
                  onChange={(e) => setFormData({ ...formData, fecha_termino: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-2 pt-4">
              <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white"><Save className="w-4 h-4 mr-2" />Crear Tarea y Avanzar</Button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default NuevaTareaModal;