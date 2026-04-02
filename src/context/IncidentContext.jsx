
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
    import { supabase } from '@/lib/customSupabaseClient';

    const IncidentContext = createContext(null);

    export const useIncidents = () => {
      const context = useContext(IncidentContext);
      if (!context) {
        throw new Error('useIncidents debe ser usado dentro de IncidentProvider');
      }
      return context;
    };

    export const IncidentProvider = ({ children }) => {
      const [incidentes, setIncidentes] = useState([]);
      const [sistemas, setSistemas] = useState([]);
      const [recursos, setRecursos] = useState([]);
      const [empresas, setEmpresas] = useState([]);
      const [tiposRequerimiento, setTiposRequerimiento] = useState([]);
      const [etapas, setEtapas] = useState([]);
      const [estadosIncidente, setEstadosIncidente] = useState([]);
      const [estadosTarea, setEstadosTarea] = useState([]);
      const [tareas, setTareas] = useState([]);
      const [actividades, setActividades] = useState([]);
      const [estadosActividad, setEstadosActividad] = useState([]);
      const [loading, setLoading] = useState(true);

      const fetchData = useCallback(async () => {
        setLoading(true);
        try {
          const [
            { data: incidentesData, error: incidentesError },
            { data: sistemasData, error: sistemasError },
            { data: recursosData, error: recursosError },
            { data: empresasData, error: empresasError },
            { data: tiposData, error: tiposError },
            { data: etapasData, error: etapasError },
            { data: estadosIncidenteData, error: estadosIncidenteError },
            { data: estadosTareaData, error: estadosTareaError },
            { data: tareasData, error: tareasError },
            { data: actividadesData, error: actividadesError },
            { data: estadosActividadData, error: estadosActividadError }
          ] = await Promise.all([
            supabase.from('incidentes').select(`
              *,
              sistemas:sistema_id(nombre),
              recursos:asignado_a_id(nombre),
              estados_incidente:estado_incidente_id(id, nombre, color),
              etapas:etapa_id(id, nombre, orden),
              reportado_por:reportado_por_id(nombre),
              tipos_requerimiento:tipo_requerimiento_id(nombre)
            `),
            supabase.from('sistemas').select('*'),
            supabase.from('recursos').select('*, empresa:empresa_id(nombre)'),
            supabase.from('empresas').select('*'),
            supabase.from('tipos_requerimiento').select('*'),
            supabase.from('etapas').select('*').order('orden'),
            supabase.from('estados_incidente').select('*'),
            supabase.from('estados_tarea').select('*'),
            supabase.from('tareas').select('*, estado:estado_tarea_id(nombre, color), responsable:responsable_id(nombre), etapa:etapa_id(nombre), incidente:incidente_id(numero, titulo)'),
            supabase.from('actividades').select('*, estado:estado_actividad_id(nombre, color), responsable:responsable_id(nombre), tarea:tarea_id(nombre)'),
            supabase.from('estados_actividad').select('*')
          ]);

          if (incidentesError) throw incidentesError;
          if (sistemasError) throw sistemasError;
          if (recursosError) throw recursosError;
          if (empresasError) throw empresasError;
          if (tiposError) throw tiposError;
          if (etapasError) throw etapasError;
          if (estadosIncidenteError) throw estadosIncidenteError;
          if (estadosTareaError) throw estadosTareaError;
          if (tareasError) throw tareasError;
          if (actividadesError) throw actividadesError;
          if (estadosActividadError) throw estadosActividadError;

          const formattedIncidentes = incidentesData.map(inc => ({
            ...inc,
            sistema: inc.sistemas?.nombre,
            asignadoA: inc.recursos?.nombre,
            estado: inc.estados_incidente?.nombre,
            estadoColor: inc.estados_incidente?.color,
            etapa: inc.etapas?.nombre,
            reportadoPor: inc.reportado_por?.nombre,
            tipoRequerimiento: inc.tipos_requerimiento?.nombre,
          }));
          
          setIncidentes(formattedIncidentes || []);
          setSistemas(sistemasData || []);
          setRecursos(recursosData || []);
          setEmpresas(empresasData || []);
          setTiposRequerimiento(tiposData || []);
          setEtapas(etapasData || []);
          setEstadosIncidente(estadosIncidenteData || []);
          setEstadosTarea(estadosTareaData || []);
          setTareas(tareasData || []);
          setActividades(actividadesData || []);
          setEstadosActividad(estadosActividadData || []);

        } catch (error) {
          console.error("Error fetching data from Supabase:", error);
        } finally {
          setLoading(false);
        }
      }, []);

      useEffect(() => {
        fetchData();
      }, [fetchData]);

      const getEstadoGeneral = (estadoNombre, etapaNombre) => {
        if (estadoNombre === 'Cancelado' || (etapaNombre === 'Paso a Producción' && estadoNombre === 'Finalizado')) {
          return 'Cerrado';
        }
        return 'Abierto';
      };

      const agregarIncidente = async (incidente) => {
        const { data: ultimoIncidente, error: ultimoIncidenteError } = await supabase
          .from('incidentes')
          .select('numero')
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (ultimoIncidenteError && ultimoIncidenteError.code !== 'PGRST116') {
          throw ultimoIncidenteError;
        }

        let nuevoNumero;
        if (ultimoIncidente) {
          const partes = ultimoIncidente.numero.split('-');
          const ultimoCorrelativo = parseInt(partes[partes.length - 1], 10);
          nuevoNumero = (ultimoCorrelativo || 0) + 1;
        } else {
          nuevoNumero = 1;
        }

        const numero = `INC-${new Date().getFullYear()}-${String(nuevoNumero).padStart(3, '0')}`;
        
        const estado = estadosIncidente.find(e => e.id === incidente.estado_incidente_id);
        const etapa = etapas.find(e => e.id === incidente.etapa_id);
        const estadoGeneral = getEstadoGeneral(estado?.nombre, etapa?.nombre);

        const { data: nuevoIncidente, error } = await supabase
          .from('incidentes')
          .insert([{ ...incidente, numero, estado_general: estadoGeneral }])
          .select()
          .single();

        if (error) throw error;
        fetchData();
        return nuevoIncidente;
      };

      const actualizarIncidente = async (id, datosActualizados) => {
        const datosParaActualizar = { ...datosActualizados };
        
        const incidenteActual = incidentes.find(i => i.id === id);
        const nuevoEstadoId = datosParaActualizar.estado_incidente_id || incidenteActual.estado_incidente_id;
        const nuevaEtapaId = datosParaActualizar.etapa_id || incidenteActual.etapa_id;

        const estado = estadosIncidente.find(e => e.id === nuevoEstadoId);
        const etapa = etapas.find(e => e.id === nuevaEtapaId);
        
        const estadoGeneral = getEstadoGeneral(estado?.nombre, etapa?.nombre);
        datosParaActualizar.estado_general = estadoGeneral;

        if (estadoGeneral === 'Cerrado' && !incidenteActual.fecha_cierre) {
            datosParaActualizar.fecha_cierre = new Date().toISOString();
        }

        const { error } = await supabase.from('incidentes').update(datosParaActualizar).eq('id', id);
        if (error) throw error;
        await fetchData();
      };

      const agregarBitacora = async (incidenteId, actividad, observaciones = null) => {
        const { error } = await supabase.from('bitacora').insert([{ incidente_id: incidenteId, actividad, observaciones }]);
        if (error) throw error;
      };

      const agregarTarea = async (tarea) => {
        const { data, error } = await supabase.from('tareas').insert([tarea]).select().single();
        if (error) throw error;
        await fetchData();
        return data;
      }

      const actualizarTarea = async (id, datos) => {
        const { error } = await supabase.from('tareas').update(datos).eq('id', id);
        if (error) throw error;
        await fetchData();
      };

      const agregarItem = async (tabla, item) => {
        const { data, error } = await supabase.from(tabla).insert([item]).select().single();
        if (error) throw error;
        await fetchData();
        return data;
      };

      const actualizarItem = async (tabla, id, datos) => {
        const { error } = await supabase.from(tabla).update(datos).eq('id', id);
        if (error) throw error;
        await fetchData();
      };

      const eliminarItem = async (tabla, id) => {
        const { error } = await supabase.from(tabla).delete().eq('id', id);
        if (error) throw error;
        await fetchData();
      };

      const value = {
        incidentes,
        sistemas,
        recursos,
        empresas,
        tiposRequerimiento,
        etapas,
        estadosIncidente,
        estadosTarea,
        tareas,
        actividades,
        estadosActividad,
        loading,
        fetchData,
        agregarIncidente,
        actualizarIncidente,
        agregarBitacora,
        agregarTarea,
        actualizarTarea,
        agregarItem,
        actualizarItem,
        eliminarItem
      };

      return (
        <IncidentContext.Provider value={value}>
          {children}
        </IncidentContext.Provider>
      );
    };
