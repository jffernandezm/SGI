import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIncidents } from '@/context/IncidentContext';
import { useToast } from '@/components/ui/use-toast';

const NuevoIncidenteModal = ({ isOpen, onClose }) => {
  const { sistemas, recursos, agregarIncidente, etapas, estadosIncidente, agregarItem, tiposRequerimiento, estadosTarea } = useIncidents();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    titulo: '',
    descripcion: '',
    nro_referencia: '',
    sistema_id: '',
    tipo_requerimiento_id: '',
    asignado_a_id: '',
    prioridad: 'Media',
    fecha_compromiso: '',
    fecha_reporte: new Date().toISOString().slice(0, 16),
    reportado_por_id: ''
  });
  
  const [etapaInicialId, setEtapaInicialId] = useState(null);
  const [estadoInicialId, setEstadoInicialId] = useState(null);

  useEffect(() => {
    if (etapas.length > 0 && estadosIncidente.length > 0) {
      const etapaRegistrado = etapas.find(e => e.nombre === 'Registrado');
      if (etapaRegistrado) {
        setEtapaInicialId(etapaRegistrado.id);
        const estadoNuevo = estadosIncidente.find(s => s.etapa_id === etapaRegistrado.id && s.nombre === 'Nuevo');
        if (estadoNuevo) {
          setEstadoInicialId(estadoNuevo.id);
        }
      }
    }
  }, [etapas, estadosIncidente]);

  const sortedSistemas = useMemo(() => [...sistemas].sort((a, b) => a.nombre.localeCompare(b.nombre)), [sistemas]);
  const sortedRecursos = useMemo(() => [...recursos].sort((a, b) => a.nombre.localeCompare(b.nombre)), [recursos]);
  const sortedTiposRequerimiento = useMemo(() => [...tiposRequerimiento].sort((a, b) => a.nombre.localeCompare(b.nombre)), [tiposRequerimiento]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.titulo || !formData.descripcion || !formData.sistema_id || !formData.reportado_por_id || !formData.tipo_requerimiento_id) {
      toast({
        title: "Error",
        description: "Título, descripción, sistema, tipo de requerimiento y quién reporta son campos obligatorios.",
        variant: "destructive"
      });
      return;
    }
    if (!etapaInicialId || !estadoInicialId) {
      toast({
        title: "Error",
        description: "No se pudieron determinar la etapa y estado iniciales. Intente de nuevo.",
        variant: "destructive"
      });
      return;
    }

    try {
      const dataToSave = {
        ...formData,
        etapa_id: etapaInicialId,
        estado_incidente_id: estadoInicialId,
        asignado_a_id: formData.asignado_a_id || null,
        nro_referencia: formData.nro_referencia || null,
        tipo_requerimiento_id: formData.tipo_requerimiento_id || null,
        fecha_compromiso: formData.fecha_compromiso || null,
        fecha_reporte: formData.fecha_reporte || new Date().toISOString(),
      };
      
      const nuevoIncidente = await agregarIncidente(dataToSave);
      
      if (dataToSave.asignado_a_id) {
        await agregarItem('asignaciones_historial', {
            incidente_id: nuevoIncidente.id,
            etapa_id: etapaInicialId,
            recurso_id: dataToSave.asignado_a_id,
        });
      }

      const tipoReq = sortedTiposRequerimiento.find(t => t.id === dataToSave.tipo_requerimiento_id);
      if (tipoReq && tipoReq.nombre !== 'Incidente') {
          const estadoNuevaTarea = estadosTarea.find(e => e.nombre === 'Nueva');
          await agregarItem('tareas', {
            incidente_id: nuevoIncidente.id,
            nombre: `Tarea inicial para ${tipoReq.nombre}`,
            detalle: `Tarea automática para requerimiento tipo ${tipoReq.nombre}`,
            estado_tarea_id: estadoNuevaTarea?.id,
            etapa_id: etapaInicialId,
          });
      }

      toast({
        title: "Incidente creado",
        description: `Incidente ${nuevoIncidente.numero} creado exitosamente.`,
      });
      
      setFormData({
        titulo: '',
        descripcion: '',
        nro_referencia: '',
        sistema_id: '',
        tipo_requerimiento_id: '',
        asignado_a_id: '',
        prioridad: 'Media',
        fecha_compromiso: '',
        fecha_reporte: new Date().toISOString().slice(0, 16),
        reportado_por_id: ''
      });
      
      onClose();
    } catch (error) {
       console.error("Error creating incident:", error);
      toast({
        title: "Error",
        description: "Ocurrió un error al crear el incidente: " + error.message,
        variant: "destructive"
      });
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ duration: 0.3 }}
            className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white rounded-xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold gradient-text">Nuevo Incidente</h2>
              <Button onClick={onClose} variant="ghost" size="sm">
                <X className="w-4 h-4" />
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Título *</label>
                <input type="text" value={formData.titulo} onChange={(e) => handleChange('titulo', e.target.value)} className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg" placeholder="Título descriptivo del incidente" required />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Descripción *</label>
                <textarea value={formData.descripcion} onChange={(e) => handleChange('descripcion', e.target.value)} rows={4} className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg" placeholder="Descripción detallada del problema" required/>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Sistema *</label>
                  <select value={formData.sistema_id} onChange={(e) => handleChange('sistema_id', e.target.value)} required className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg">
                    <option value="">Seleccionar sistema</option>
                    {sortedSistemas.map(sistema => (<option key={sistema.id} value={sistema.id}>{sistema.nombre}</option>))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tipo Requerimiento *</label>
                  <select value={formData.tipo_requerimiento_id} onChange={(e) => handleChange('tipo_requerimiento_id', e.target.value)} required className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg">
                    <option value="">Seleccionar tipo</option>
                    {sortedTiposRequerimiento.map(tipo => (<option key={tipo.id} value={tipo.id}>{tipo.nombre}</option>))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Reportado por *</label>
                  <select value={formData.reportado_por_id} onChange={(e) => handleChange('reportado_por_id', e.target.value)} required className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg">
                    <option value="">Seleccionar recurso</option>
                    {sortedRecursos.map(recurso => (<option key={recurso.id} value={recurso.id}>{recurso.nombre}</option>))}
                  </select>
                </div>
                 <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Prioridad</label>
                  <select value={formData.prioridad} onChange={(e) => handleChange('prioridad', e.target.value)} className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg">
                    <option value="Baja">Baja</option>
                    <option value="Media">Media</option>
                    <option value="Alta">Alta</option>
                  </select>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Asignado a</label>
                  <select value={formData.asignado_a_id} onChange={(e) => handleChange('asignado_a_id', e.target.value)} className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg">
                    <option value="">Seleccionar recurso</option>
                    {sortedRecursos.map(recurso => (<option key={recurso.id} value={recurso.id}>{recurso.nombre}</option>))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Fecha de Reporte *</label>
                  <input type="datetime-local" value={formData.fecha_reporte} onChange={(e) => handleChange('fecha_reporte', e.target.value)} className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg" required/>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Fecha de Compromiso</label>
                  <input type="datetime-local" value={formData.fecha_compromiso} onChange={(e) => handleChange('fecha_compromiso', e.target.value)} className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg"/>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nro. Referencia</label>
                  <input type="text" value={formData.nro_referencia} onChange={(e) => handleChange('nro_referencia', e.target.value)} className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg" placeholder="Ej: JIRA-123"/>
                </div>
              </div>

              <div className="flex space-x-4 pt-4">
                <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"><Save className="w-4 h-4 mr-2" />Crear Incidente</Button>
                <Button type="button" onClick={onClose} variant="outline">Cancelar</Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default NuevoIncidenteModal;