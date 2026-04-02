import React, { useState, useMemo } from 'react';
    import { Helmet } from 'react-helmet';
    import { motion } from 'framer-motion';
    import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
    import { Button } from '@/components/ui/button';
    import { 
      Plus, Edit, Trash2, Building, UserCheck, Layers, ListTodo, CheckSquare, FileText, Briefcase, Activity, ArrowUpDown
    } from 'lucide-react';
    import { useIncidents } from '@/context/IncidentContext';
    import { useToast } from '@/components/ui/use-toast';

    const Mantenedores = () => {
      const { 
        sistemas, recursos, etapas, estadosIncidente, estadosTarea, tiposRequerimiento, empresas, estadosActividad,
        agregarItem, actualizarItem, eliminarItem
      } = useIncidents();
      
      const { toast } = useToast();
      
      const [activeTab, setActiveTab] = useState('sistemas');
      const [editingItem, setEditingItem] = useState(null);
      const [showForm, setShowForm] = useState(false);
      const [formData, setFormData] = useState({});
      const [sortConfig, setSortConfig] = useState({ key: 'nombre', direction: 'ascending' });

      const sortedData = useMemo(() => {
        const sortItems = (items, config) => {
            const sorted = [...items];
            if (config.key) {
                sorted.sort((a, b) => {
                    const valA = config.key === 'empresa' ? a.empresa?.nombre : a[config.key];
                    const valB = config.key === 'empresa' ? b.empresa?.nombre : b[config.key];

                    if (valA < valB) return config.direction === 'ascending' ? -1 : 1;
                    if (valA > valB) return config.direction === 'ascending' ? 1 : -1;
                    return 0;
                });
            }
            return sorted;
        };

        return {
          sistemas: sortItems(sistemas, sortConfig),
          recursos: sortItems(recursos, sortConfig),
          empresas: sortItems(empresas, sortConfig),
          etapas: sortItems(etapas, { key: 'orden', direction: 'ascending' }), // Etapas always sorted by 'orden'
          estadosIncidente: sortItems(estadosIncidente, sortConfig),
          estadosTarea: sortItems(estadosTarea, sortConfig),
          estadosActividad: sortItems(estadosActividad, sortConfig),
          tiposRequerimiento: sortItems(tiposRequerimiento, sortConfig),
        }
      }, [sistemas, recursos, empresas, etapas, estadosIncidente, estadosTarea, estadosActividad, tiposRequerimiento, sortConfig]);

      const requestSort = (key) => {
        let direction = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
      };

      const resetForm = () => {
        setFormData({});
        setEditingItem(null);
        setShowForm(false);
      };

      const handleSave = async (type) => {
        let tableName = type;
        if (type === 'estadosIncidente') tableName = 'estados_incidente';
        if (type === 'estadosTarea') tableName = 'estados_tarea';
        if (type === 'estadosActividad') tableName = 'estados_actividad';
        if (type === 'tiposRequerimiento') tableName = 'tipos_requerimiento';
        
        if (!formData.nombre) {
          toast({ title: "Error", description: "El nombre es obligatorio", variant: "destructive" });
          return;
        }

        try {
          const dataToSave = { ...formData };
          if (dataToSave.empresa_id === '') dataToSave.empresa_id = null;
          
          if (tableName === 'recursos') {
            delete dataToSave.empresa;
          }

          if (editingItem) {
            await actualizarItem(tableName, editingItem.id, dataToSave);
            toast({ title: "Actualizado", description: "El elemento se ha actualizado correctamente" });
          } else {
            await agregarItem(tableName, dataToSave);
            toast({ title: "Creado", description: "El elemento se ha creado correctamente" });
          }
          resetForm();
        } catch (error) {
          toast({ title: "Error", description: `Ocurrió un error al guardar: ${error.message}`, variant: "destructive" });
        }
      };

      const handleEdit = (item) => {
        setEditingItem(item);
        setFormData({ ...item });
        setShowForm(true);
      };

      const handleDelete = async (type, id) => {
        let tableName = type;
        if (type === 'estadosIncidente') tableName = 'estados_incidente';
        if (type === 'estadosTarea') tableName = 'estados_tarea';
        if (type === 'estadosActividad') tableName = 'estados_actividad';
        if (type === 'tiposRequerimiento') tableName = 'tipos_requerimiento';
        
        if (!window.confirm("¿Estás seguro de que quieres eliminar este elemento?")) return;

        try {
          await eliminarItem(tableName, id);
          toast({ title: "Eliminado", description: "El elemento se ha eliminado correctamente" });
        } catch (error) {
          toast({ title: "Error", description: `Ocurrió un error al eliminar: ${error.message}`, variant: "destructive" });
        }
      };

      const SortableHeader = ({ label, sortKey }) => (
        <th className="text-left py-3 px-6 text-gray-500 font-medium text-sm cursor-pointer" onClick={() => requestSort(sortKey)}>
            <div className="flex items-center">
                {label}
                <ArrowUpDown className="w-4 h-4 ml-2" />
            </div>
        </th>
      );

      const renderTable = (data, type, columns) => (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800 capitalize">{type.replace(/([A-Z])/g, ' $1')}</h3>
              <Button onClick={() => { resetForm(); setShowForm(true); }} className="bg-blue-600 hover:bg-blue-700 text-white">
                <Plus className="w-4 h-4 mr-2" /> Agregar
              </Button>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  {columns.map(col => <SortableHeader key={col.key} label={col.label} sortKey={col.key} />)}
                  <th className="text-left py-3 px-6 text-gray-500 font-medium text-sm">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item, index) => (
                  <motion.tr key={item.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: index * 0.05 }} className="border-b border-gray-200 hover:bg-gray-50">
                    {columns.map(col => <td key={col.key} className="py-4 px-6 text-gray-700">{col.render ? col.render(item) : (col.data ? col.data[item[col.key]] : item[col.key] || '-')}</td>)}
                    <td className="py-4 px-6"><div className="flex space-x-2">
                      <Button onClick={() => handleEdit(item)} size="sm" variant="outline"><Edit className="w-4 h-4" /></Button>
                      <Button onClick={() => handleDelete(type, item.id)} size="sm" variant="destructive"><Trash2 className="w-4 h-4" /></Button>
                    </div></td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.length === 0 && <div className="text-center py-12"><p className="text-gray-500">No hay elementos registrados</p></div>}
        </div>
      );
      
      const getFormFields = (type) => {
        switch (type) {
            case 'sistemas': return [{ key: 'nombre', label: 'Nombre del Sistema', type: 'text', required: true }, { key: 'descripcion', label: 'Descripción', type: 'textarea' }];
            case 'recursos': return [{ key: 'nombre', label: 'Nombre Completo', type: 'text', required: true }, { key: 'email', label: 'Email', type: 'email' }, { key: 'rol', label: 'Rol', type: 'text' }, { key: 'empresa_id', label: 'Empresa', type: 'select', options: [...empresas].sort((a,b) => a.nombre.localeCompare(b.nombre)) }];
            case 'empresas': return [{ key: 'nombre', label: 'Nombre Empresa', type: 'text', required: true }];
            case 'etapas': return [{ key: 'nombre', label: 'Nombre Etapa', type: 'text', required: true }, { key: 'orden', label: 'Orden', type: 'number', required: true }];
            case 'estadosIncidente': return [{ key: 'nombre', label: 'Nombre Estado', type: 'text', required: true }, { key: 'etapa_id', label: 'Etapa', type: 'select', options: [...etapas].sort((a,b) => a.orden - b.orden), required: true }, { key: 'color', label: 'Color', type: 'color' }];
            case 'estadosTarea': return [{ key: 'nombre', label: 'Nombre Estado Tarea', type: 'text', required: true }];
            case 'estadosActividad': return [{ key: 'nombre', label: 'Nombre Estado Actividad', type: 'text', required: true }];
            case 'tiposRequerimiento': return [{ key: 'nombre', label: 'Nombre del Tipo', type: 'text', required: true }, { key: 'descripcion', label: 'Descripción', type: 'textarea' }];
            default: return [];
        }
      }

      const renderForm = (type) => {
        if (!showForm) return null;
        const fields = getFormFields(type);
        
        return (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-6 rounded-xl border border-gray-200 mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">{editingItem ? 'Editar' : 'Agregar'} <span className="capitalize">{type.replace(/([A-Z])/g, ' $1')}</span></h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {fields.map(field => (
                <div key={field.key} className={field.type === 'textarea' ? 'md:col-span-2' : ''}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">{field.label} {field.required && '*'}</label>
                  {field.type === 'textarea' ? (<textarea value={formData[field.key] || ''} onChange={e => setFormData({ ...formData, [field.key]: e.target.value })} rows={3} className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"/>)
                  : field.type === 'select' ? (<select value={formData[field.key] || ''} onChange={e => setFormData({ ...formData, [field.key]: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"><option value="">Seleccionar...</option>{field.options.map(o => <option key={o.id} value={o.id}>{o.nombre}</option>)}</select>)
                  : (<input type={field.type || 'text'} value={formData[field.key] || ''} onChange={e => setFormData({ ...formData, [field.key]: field.type === 'number' ? parseInt(e.target.value) : e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"/>)}
                </div>
              ))}
            </div>
            <div className="flex space-x-2 mt-6">
              <Button onClick={() => handleSave(type)} className="bg-green-600 hover:bg-green-700 text-white">Guardar</Button>
              <Button onClick={resetForm} variant="ghost">Cancelar</Button>
            </div>
          </motion.div>
        );
      };
      
      const tabsConfig = [
          { value: 'sistemas', icon: Building, label: 'Sistemas', data: sortedData.sistemas, columns: [{ key: 'nombre', label: 'Nombre' }, { key: 'descripcion', label: 'Descripción' }] },
          { value: 'recursos', icon: UserCheck, label: 'Recursos', data: sortedData.recursos, columns: [{ key: 'nombre', label: 'Nombre' }, { key: 'email', label: 'Email' }, { key: 'rol', label: 'Rol' }, { key: 'empresa', label: 'Empresa', render: (item) => item.empresa?.nombre || '-' }] },
          { value: 'empresas', icon: Briefcase, label: 'Empresas', data: sortedData.empresas, columns: [{ key: 'nombre', label: 'Nombre' }] },
          { value: 'tiposRequerimiento', icon: FileText, label: 'Tipos Req.', data: sortedData.tiposRequerimiento, columns: [{ key: 'nombre', label: 'Nombre' }, { key: 'descripcion', label: 'Descripción' }] },
          { value: 'etapas', icon: Layers, label: 'Etapas', data: sortedData.etapas, columns: [{ key: 'nombre', label: 'Nombre' }, { key: 'orden', label: 'Orden' }] },
          { value: 'estadosIncidente', icon: ListTodo, label: 'Estados Inc.', data: sortedData.estadosIncidente, columns: [{ key: 'nombre', label: 'Nombre' }, { key: 'etapa_id', label: 'Etapa', data: etapas.reduce((acc, e) => ({...acc, [e.id]: e.nombre}), {}) }]},
          { value: 'estadosTarea', icon: CheckSquare, label: 'Estados Tarea', data: sortedData.estadosTarea, columns: [{ key: 'nombre', label: 'Nombre' }] },
          { value: 'estadosActividad', icon: Activity, label: 'Estados Act.', data: sortedData.estadosActividad, columns: [{ key: 'nombre', label: 'Nombre' }] }
      ];


      return (
        <>
          <Helmet>
            <title>Mantenedores - Sistema de Gestión de Incidentes</title>
            <meta name="description" content="Administración de entidades del sistema." />
          </Helmet>
          <div className="space-y-6">
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <h1 className="text-3xl font-bold gradient-text mb-2">Mantenedores</h1>
              <p className="text-gray-500">Administración de entidades maestras del sistema.</p>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}>
              <Tabs value={activeTab} onValueChange={v => { setActiveTab(v); resetForm(); setSortConfig({ key: 'nombre', direction: 'ascending' }); }} className="space-y-6">
                <TabsList className="grid w-full grid-cols-4 sm:grid-cols-8 bg-gray-100 p-1 rounded-lg">
                    {tabsConfig.map(tab => (
                      <TabsTrigger key={tab.value} value={tab.value} className="flex items-center space-x-2 data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-blue-600">
                        <tab.icon className="w-4 h-4" /> <span className="hidden sm:inline">{tab.label}</span>
                      </TabsTrigger>
                    ))}
                </TabsList>
                
                {tabsConfig.map(tab => (
                     <TabsContent key={tab.value} value={tab.value} className="space-y-6">
                        {renderForm(tab.value)}
                        {renderTable(tab.data, tab.value, tab.columns)}
                     </TabsContent>
                ))}
              </Tabs>
            </motion.div>
          </div>
        </>
      );
    };

    export default Mantenedores;