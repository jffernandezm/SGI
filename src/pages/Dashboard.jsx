import React, { useMemo, useState } from 'react';
    import { Helmet } from 'react-helmet';
    import { motion } from 'framer-motion';
    import { useNavigate, Link } from 'react-router-dom';
    import { 
      AlertTriangle, 
      Clock, 
      CheckCircle, 
      XCircle,
      PieChart as PieChartIcon,
      BarChart3,
      Calendar,
      ArrowUpDown
    } from 'lucide-react';
    import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
    import { useIncidents } from '@/context/IncidentContext';

    const Dashboard = () => {
      const { incidentes, recursos, empresas, estadosIncidente, loading } = useIncidents();
      const navigate = useNavigate();
      const [sortConfig, setSortConfig] = useState({ key: 'created_at', direction: 'descending' });

      const handleStatClick = (filter) => {
        navigate('/incidentes', { state: { filter } });
      };

      const handlePieClick = (payload, filterKey) => {
        if (payload && payload.name) {
          if (filterKey === 'recurso') {
            const recurso = recursos.find(r => r.nombre === payload.name);
            if (recurso) handleStatClick({ recurso: recurso.id });
          } else if (filterKey === 'estado') {
            handleStatClick({ estadoNombre: payload.name });
          }
        }
      };

      const incidentesPorRecursoEntersoft = useMemo(() => {
        if (loading) return [];
        const entesoftId = empresas.find(e => e.nombre === 'Entersoft')?.id;
        if (!entesoftId) return [];

        const recursosEntersoft = recursos.filter(r => r.empresa_id === entesoftId);
        
        const data = recursosEntersoft.map(recurso => ({
          name: recurso.nombre,
          value: incidentes.filter(inc => inc.asignado_a_id === recurso.id).length
        })).filter(item => item.value > 0);

        return data;
      }, [incidentes, recursos, empresas, loading]);

      const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#A855F7', '#6366F1', '#F97316'];

      const estadosData = useMemo(() => {
        if (loading) return [];
        
        const counts = {};
        const stateInfo = {};

        incidentes.forEach(inc => {
          if (inc.estado) {
            counts[inc.estado] = (counts[inc.estado] || 0) + 1;
            if (!stateInfo[inc.estado]) {
              const estadoDetails = estadosIncidente.find(e => e.nombre === inc.estado);
              stateInfo[inc.estado] = { color: estadoDetails?.color || '#cccccc' };
            }
          }
        });

        return Object.keys(counts).map(name => ({
          name,
          value: counts[name],
          color: stateInfo[name].color
        }));
      }, [incidentes, estadosIncidente, loading]);

      const requestSort = (key) => {
        let direction = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
          direction = 'descending';
        }
        setSortConfig({ key, direction });
      };

      const todosIncidentesAbiertos = useMemo(() => {
        let abiertos = incidentes.filter(inc => inc.estado_general === 'Abierto');
        if (sortConfig.key) {
            abiertos.sort((a, b) => {
                let valA = a[sortConfig.key];
                let valB = b[sortConfig.key];

                if (sortConfig.key === 'etapa' || sortConfig.key === 'estado' || sortConfig.key === 'asignadoA') {
                    valA = valA || '';
                    valB = valB || '';
                }

                if (valA < valB) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (valA > valB) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        return abiertos;
      }, [incidentes, sortConfig]);

      const SortableHeader = ({ label, sortKey }) => (
        <th className="text-left py-3 px-4 text-gray-500 font-medium cursor-pointer" onClick={() => requestSort(sortKey)}>
            <div className="flex items-center">
                {label}
                <ArrowUpDown className="w-4 h-4 ml-2" />
            </div>
        </th>
      );

      if (loading) {
        return <div className="flex justify-center items-center h-full"><p>Cargando dashboard...</p></div>;
      }

      const totalIncidentes = incidentes.length;
      const incidentesAbiertos = incidentes.filter(inc => inc.estado_general === 'Abierto').length;
      const incidentesCerrados = incidentes.filter(inc => inc.estado_general === 'Cerrado').length;
      const incidentesVencidos = incidentes.filter(inc => {
        if (inc.fecha_compromiso && inc.estado_general === 'Abierto') {
          return new Date(inc.fecha_compromiso) < new Date();
        }
        return false;
      }).length;

      const stats = [
        { name: 'Total Incidentes', value: totalIncidentes, icon: AlertTriangle, color: 'text-blue-500', bgColor: 'bg-blue-100', filter: {} },
        { name: 'Incidentes Abiertos', value: incidentesAbiertos, icon: Clock, color: 'text-yellow-500', bgColor: 'bg-yellow-100', filter: { estadoGeneral: 'Abierto' } },
        { name: 'Incidentes Cerrados', value: incidentesCerrados, icon: CheckCircle, color: 'text-green-500', bgColor: 'bg-green-100', filter: { estadoGeneral: 'Cerrado' } },
        { name: 'Incidentes Vencidos', value: incidentesVencidos, icon: XCircle, color: 'text-red-500', bgColor: 'bg-red-100', filter: { estadoNombre: 'vencidos' } }
      ];

      return (
        <>
          <Helmet>
            <title>Dashboard - Sistema de Gestión de Incidentes</title>
            <meta name="description" content="Panel principal con estadísticas y métricas de incidentes de TI" />
          </Helmet>

          <div className="space-y-8">
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <h1 className="text-3xl font-bold gradient-text mb-2">Dashboard</h1>
              <p className="text-gray-500">Resumen general del estado de incidentes</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              {stats.map((stat, index) => (
                <motion.div
                  key={stat.name}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  onClick={() => handleStatClick(stat.filter)}
                  className="bg-white p-6 rounded-xl border border-gray-200 cursor-pointer card-hover"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">{stat.name}</p>
                      <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
                    </div>
                    <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                      <stat.icon className={`w-6 h-6 ${stat.color}`} />
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="bg-white p-6 rounded-xl border border-gray-200"
              >
                <div className="flex items-center space-x-2 mb-6">
                  <PieChartIcon className="w-5 h-5 text-blue-500" />
                  <h2 className="text-xl font-semibold text-gray-800">Incidentes por Recurso (Entersoft)</h2>
                </div>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={incidentesPorRecursoEntersoft}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                        onClick={(data) => handlePieClick(data, 'recurso')}
                        className="cursor-pointer"
                      >
                        {incidentesPorRecursoEntersoft.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => [`${value} incidentes`, 'Total']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.4 }}
                className="bg-white p-6 rounded-xl border border-gray-200"
              >
                <div className="flex items-center space-x-2 mb-6">
                  <BarChart3 className="w-5 h-5 text-purple-500" />
                  <h2 className="text-xl font-semibold text-gray-800">Distribución por Estados</h2>
                </div>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={estadosData} cx="50%" cy="50%" outerRadius={100} fill="#8884d8" dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false} onClick={(data) => handlePieClick(data, 'estado')} className="cursor-pointer">
                        {estadosData.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.color} />))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '8px', color: '#1F2937' }}/>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>
            </div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.5 }} className="bg-white p-6 rounded-xl border border-gray-200">
              <div className="flex items-center space-x-2 mb-6">
                <Calendar className="w-5 h-5 text-green-500" />
                <h2 className="text-xl font-semibold text-gray-800">Todos los Incidentes Abiertos</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr className="border-b border-gray-200">
                      <SortableHeader label="Número" sortKey="numero" />
                      <SortableHeader label="Título" sortKey="titulo" />
                      <SortableHeader label="Etapa" sortKey="etapa" />
                      <SortableHeader label="Estado" sortKey="estado" />
                      <SortableHeader label="Asignado" sortKey="asignadoA" />
                      <SortableHeader label="Prioridad" sortKey="prioridad" />
                    </tr>
                  </thead>
                  <tbody>
                    {todosIncidentesAbiertos.map((incidente) => (
                      <tr key={incidente.id} className="border-b border-gray-200 hover:bg-gray-50 transition-colors">
                        <td className="py-3 px-4">
                           <Link to={`/incidentes/${incidente.id}`} className="text-blue-600 hover:underline font-medium">{incidente.numero}</Link>
                        </td>
                        <td className="py-3 px-4 text-gray-800">{incidente.titulo}</td>
                        <td className="py-3 px-4 text-gray-600">{incidente.etapa}</td>
                        <td className="py-3 px-4">
                            <span 
                                className="status-badge"
                                style={{
                                    backgroundColor: `${incidente.estadoColor}1A`,
                                    color: incidente.estadoColor
                                }}
                            >
                                {incidente.estado}
                            </span>
                        </td>
                        <td className="py-3 px-4 text-gray-600">{incidente.asignadoA || '-'}</td>
                        <td className="py-3 px-4"><span className={`status-badge priority-${incidente.prioridad?.toLowerCase()}`}>{incidente.prioridad}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </div>
        </>
      );
    };

    export default Dashboard;