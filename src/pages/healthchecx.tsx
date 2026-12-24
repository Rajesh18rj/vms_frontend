import React, { Fragment, useEffect, useState } from "react";
import ReactApexChart from "react-apexcharts";
import { Tab } from "@headlessui/react";
import { CommonHelper } from "../helper/helper";
import { Cctv, DownloadIcon, HeartCrackIcon, HeartIcon, Route, Router } from "lucide-react";
import { CommonService } from "../service/commonservice.page";

const healthCheck = () => {
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [inactivelist, setInactivelist] = useState([]);
  // const [Dashboard, setDashboard] = useState([]);
  const [Dashboard, setDashboard] = useState<any>({});

  const [cameraStatus, setCameraStatus] = useState<any>({
    series: [],
    options: {},
  });
  const [nvrStatus, setnvrStatus] = useState<any>({ series: [], options: {} });
  const [last10NVRs, setLast10NVRs] = useState<any[]>([]);
  const [Last10Cameras, setLast10Cameras] = useState<any[]>([]);
  const [searchText, setSearchText] = useState("");
  const [cameraSearchText, setCameraSearchText] = useState("");



  const filteredNVRs = last10NVRs.filter((nvr: any) => {
  const text = searchText.toLowerCase();

  return (
    nvr.asset_no?.toLowerCase().includes(text) ||
    nvr.model_name?.toLowerCase().includes(text) ||
    nvr.ip_address?.toLowerCase().includes(text) ||
    nvr.location_name?.toLowerCase().includes(text) ||
    nvr.floor_name?.toLowerCase().includes(text) ||
    nvr.block_name?.toLowerCase().includes(text)
  );
});

const filteredCameras = Last10Cameras.filter((cam: any) => {
  const text = cameraSearchText.toLowerCase();

  return (
    cam.asset_no?.toLowerCase().includes(text) ||
    cam.model_name?.toLowerCase().includes(text) ||
    cam.ip_address?.toLowerCase().includes(text) ||
    cam.location_name?.toLowerCase().includes(text) ||
    cam.floor_name?.toLowerCase().includes(text) ||
    cam.block_name?.toLowerCase().includes(text)
  );
});



  useEffect(() => {
    loadData();
    dashboardNvr();
    dashboardCamera();
  }, []);

const InactiveList = async (type) => {
  try {
    // Decide API based on type
    const url =
      type === "nvrs"
        ? "/NvrList"
        : type === "cameras"
        ? "/CameraList"
        : "";

    if (!url) return;

    const response = await CommonService.GetAll(url);

    // Filter only non-working items
    const inactiveList = response.filter(
      (item) => Number(item.is_working) === 0
    );

    if (inactiveList.length === 0) {
      alert(`No inactive ${type} found`);
      return;
    }

    // Export CSV
    exportCSV(inactiveList, type);
  } catch (error) {
    console.error("Error:", error);
  }
};


  const exportCSV = (records, gender) => {
  let columns = Object.keys(records[0]);

  // Remove unwanted columns
  columns = columns.filter(
    (col) => !["id", "unique_id","created_by_id","created_on","updated_by_id","updated_on","install_date","display_order","section","section_id","roi_x","roi_y","roi_height","roi_width","nvr","nvr_id"].includes(col)
  );

  const filename = `${gender}_Timeout_List`;

  const colDelimiter = ";";
  const lineDelimiter = "\n";

  let csv = columns.join(colDelimiter) + lineDelimiter;

  records.forEach((row) => {
    csv += columns.map((col) => row[col] ?? "").join(colDelimiter);
    csv += lineDelimiter;
  });

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `${filename}.csv`;
  link.click();

  URL.revokeObjectURL(url);
};

const Manualping = async () => {
  setLoading(true);

  try {
    const Ping = await CommonService.GetAll("/CameraPing");

    if (Ping.success) {
      CommonHelper.SuccessToaster(Ping.message);

      // Existing functions
      loadData();
      dashboardNvr();
      dashboardCamera();
    }
  } catch (error) {
    console.error("Camera ping failed:", error);
    CommonHelper.ErrorToaster("Camera ping failed");
  } finally {
    setLoading(false);
  }
};

  const dashboardNvr = async () => {
    
    try {
      setLoading(true);

      const NvrData = await CommonService.GetAll(  
            "/NvrList"   
          );


 setLast10NVRs(NvrData);

      setLoading(false);
    } catch (error) {
      console.error("Error loading data:", error);
    }
  };

  const dashboardCamera = async () => {
    
    try {
      setLoading(true);

      const CameraData = await CommonService.GetAll(
            "/CameraList"   
          );   


        // ⬅️ Store last10NVRs data in state
        setLast10Cameras(CameraData);

       

      setLoading(false);
    } catch (error) {
      console.error("Error loading data:", error);
    }
  };

const loadData = async () => {
  try {
    setLoading(true);

    const DashboardData = await CommonService.GetAll("/DashBoardChartList");

    if (DashboardData) {
      const nvrData = DashboardData.nvr?.[0] || { working: 0, non_working: 0 };
      const cameraData = DashboardData.camrea?.[0] || { working: 0, non_working: 0 };

      const activeNvrs = Number(nvrData.working);
      const inactiveNvrs = Number(nvrData.non_working);
      const totalNvrs = activeNvrs + inactiveNvrs;

      const activeCameras = Number(cameraData.working);
      const inactiveCameras = Number(cameraData.non_working);
      const totalCameras = activeCameras + inactiveCameras;

      setDashboard({
        active_nvrs: activeNvrs,
        inactive_nvrs: inactiveNvrs,
        total_nvrs: totalNvrs,
        active_cameras: activeCameras,
        inactive_cameras: inactiveCameras,
        total_cameras: totalCameras,
      });

      // NVR PIE CHART
      setnvrStatus({
        series: [activeNvrs, inactiveNvrs],
        options: {
          chart: { type: "pie", height: 380 },
          title: {
            text: `Total : ${totalNvrs}`,
            align: "center",
            style: { fontSize: "20px", fontWeight: 600 },
          },
          labels: ["Working", "Not Working"],
          colors: ["#5d965d", "#ec6871"],
          legend: { position: "bottom" },
          dataLabels: {
            enabled: true,
            formatter: (val: number) => `${val.toFixed(1)}%`,
          },
        },
      });

      // CAMERA PIE CHART
      setCameraStatus({
        series: [activeCameras, inactiveCameras],
        options: {
          chart: { type: "pie", height: 380 },
          title: {
            text: `Total : ${totalCameras}`,
            align: "center",
            style: { fontSize: "20px", fontWeight: 600 },
          },
          labels: ["Working", "Not Working"],
          colors: ["#5d965d", "#ec6871"],
          legend: { position: "bottom" },
          dataLabels: {
            enabled: true,
            formatter: (val: number) => `${val.toFixed(1)}%`,
          },
        },
      });
    }
  } catch (error) {
    console.error("Error loading data:", error);
  } finally {
    setLoading(false);
  }
};



  return (
    <div>
      <div className="flex justify-between mb-4">
        <div>
          {/* <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-6">
            Dashboard
          </h2> */}
        </div>
       <button
  className={`flex gap-2 px-4 py-2 text-white rounded-lg transition ${
    loading
      ? "bg-gray-500 cursor-not-allowed"
      : "bg-blue-500 hover:bg-blue-800"
  }`}
  onClick={Manualping}
  disabled={loading}
>
  {loading ? (
    <>
      <svg
        className="animate-spin h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
        />
      </svg>
      Pinging...
    </>
  ) : (
    <>
      <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 -960 960 960" width="24" fill="#fff">
        <path d="M480-480Zm0 360q-18 0-34.5-6.5T416-146L148-415q-35-35-51.5-80T80-589q0-103 67-177t167-74q48 0 90.5 19t75.5 53q32-34 74.5-53t90.5-19q100 0 167.5 74T880-590q0 49-17 94t-51 80L543-146q-13 13-29 19.5t-34 6.5Zm40-520q10 0 19 5t14 13l68 102h166q7-17 10.5-34.5T801-590q-2-69-46-118.5T645-758q-31 0-59.5 12T536-711l-27 29q-5 6-13 9.5t-16 3.5q-8 0-16-3.5t-14-9.5l-27-29q-21-23-49-36t-60-13q-66 0-110 50.5T160-590q0 18 3 35.5t10 34.5h187q10 0 19 5t14 13l35 52 54-162q4-12 14.5-20t23.5-8Zm12 130-54 162q-4 12-15 20t-24 8q-10 0-19-5t-14-13l-68-102H236l237 237q2 2 3.5 2.5t3.5.5q2 0 3.5-.5t3.5-2.5l236-237H600q-10 0-19-5t-15-13l-34-52Z" />
      </svg>
      Run Health Check
    </>
  )}
</button>
      </div>

      <div className="grid xl:grid-cols-2 gap-6 mb-6 pie-chart-dash">
        {/* NVR Status */}
        <div className="h-full transition-all duration-300 bg-[#fff] shadow-[0_3px_10px_rgb(0,0,0,0.2)] dark:bg-[#e3e3e3]  rounded-2xl pb-3 mb-6">
          <div className=" rounded-2xl ">
            {/* Header */}
            <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center">
              <h5 className="font-semibold text-lg text-gray-800 dark:text-dark flex gap-2">
               <Router/> NVR
              </h5>
            </div>

            {/* Chart */}
            <div className="p-4">
              {loading ? (
                <div className="min-h-[325px] grid place-content-center bg-white-light/30 dark:bg-dark dark:bg-opacity-20 rounded-xl">
                  <span className="animate-spin border-2 border-gray-600 dark:border-white !border-l-transparent rounded-full w-6 h-6 inline-flex"></span>
                </div>
              ) : (
                <>
                  {/* Button Row */}
                  <div className="flex justify-end mb-3">

                    <div className="flex justify-end mb-3">
                      {Number(Dashboard?.inactive_nvrs) > 0 && (
                        <button
                          className="flex gap-2 px-4 py-2 bg-sky-500 text-white rounded-lg hover:bg-sky-700 transition"
                          onClick={() => InactiveList("nvrs")}
                        >
                          <DownloadIcon />
                          Download Not Working NVR 
                        </button>
                      )}
                    </div>

                  </div>

                  {/* Chart */}
                  {Number(Dashboard.total_nvrs) === 0 ? (
                    <div className="min-h-[325px] grid place-content-center text-gray-500 text-lg">
                      No NVR Data Available
                    </div>
                  ) : (
                    <ReactApexChart
                      series={nvrStatus.series}
                      options={nvrStatus.options}
                      type="pie"
                      height={380}
                    />
                  )}

                </>
              )}
            </div>
          </div>
        </div>

        {/* Camera Status */}
        <div className=" h-full transition-all duration-300 bg-[#fff] shadow-[0_3px_10px_rgb(0,0,0,0.2)] dark:bg-[#e3e3e3]  rounded-2xl pb-3 mb-6">
          <div className=" rounded-2xl ">
            {/* Header */}
            <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center">
              <h5 className="font-semibold text-lg text-gray-800 dark:text-dark flex gap-2">
                 <Cctv/> Camera
              </h5>
            </div>

            {/* Chart */}
            <div className="p-4">
              {loading ? (
                <div className="min-h-[325px] grid place-content-center bg-white-light/30 dark:bg-dark dark:bg-opacity-20 rounded-xl">
                  <span className="animate-spin border-2 border-gray-600 dark:border-white !border-l-transparent rounded-full w-6 h-6 inline-flex"></span>
                </div>
              ) : (
                <>
                  {/* Button Row */}
                  {/* <div className="flex justify-end mb-3">
                    <button
                      className="flex gap-2 px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-700 transition"
                      onClick={() => InactiveList("cameras")}
                    >
                      <DownloadIcon/>
                      Not Working Download
                    </button>
                  </div> */}
                  <div className="flex justify-end mb-3">
                    {Number(Dashboard?.inactive_cameras
                    ) > 0 && (
                        <button
                          className="flex gap-2 px-4 py-2 bg-sky-500 text-white rounded-lg hover:bg-sky-700 transition"
                          onClick={() => InactiveList("cameras")}
                        >
                          <DownloadIcon />
                          Download Not Working Camera
                        </button>
                      )}
                  </div>

                  {/* CAMERA STATUS PIE CHART */}
                  {Number(Dashboard.total_cameras) === 0 ? (
                    <div className="min-h-[325px] grid place-content-center text-gray-500 text-lg">
                      No Camera Data Available
                    </div>
                  ) : (
                    <ReactApexChart
                      series={cameraStatus.series}
                      options={cameraStatus.options}
                      type="pie"
                      height={380}
                    />
                  )}

                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mb-5 w-full">

        <Tab.Group>
          <Tab.List className="mt-3 flex flex-wrap border-b border-gray-300 dark:border-gray-700">
            <Tab as={Fragment}>
              {({ selected }) => (
                <button
      className={`-mb-[1px] px-4 py-2 border-b-2 transition-all duration-200 rounded-t-lg
        ${selected
          ? "bg-blue-600 text-white border-blue-600 dark:bg-blue-500 dark:border-blue-500"
          : "bg-transparent text-gray-600 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-blue-700"
        }`}
    >
                  NVR
                </button>
              )}
            </Tab>

            <Tab as={Fragment}>
              {({ selected }) => (
                <button
      className={`-mb-[1px] px-4 py-2 border-b-2 transition-all duration-200 rounded-t-lg
        ${selected
          ? "bg-blue-600 text-white border-blue-600 dark:bg-blue-500 dark:border-blue-500"
          : "bg-transparent text-gray-600 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-blue-700"
        }`}
    >
                  Camera
                </button>
              )}
            </Tab>
          </Tab.List>

          <Tab.Panels>
            <Tab.Panel>
              <div className="active pt-5">
               <div className="flex justify-between mb-4">
  <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
    NVR List
  </h2>

  <input
    type="text"
    placeholder="Search..."
    className="px-3 py-2 border rounded-lg focus:ring focus:ring-purple-300 
                         bg-white text-black dark:bg-gray-800 dark:text-white 
                         dark:border-gray-600"
    
    value={searchText}
    onChange={(e) => setSearchText(e.target.value)}
  />
</div>

                 <div
                  className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border 
                          border-gray-200 dark:border-gray-700 overflow-hidden"
                >
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                            Name
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                            Modal Name
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                            Location
                          </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                            IP Address
                          </th>
                             <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                            Last Working on
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                            Is Working
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                            Status
                          </th>

                        </tr>
                      </thead>

                <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                        {filteredNVRs.map((data: any) => (
                          <tr key={data.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                {/* <div className="flex-shrink-0 h-10 w-10">
                                  <div className="h-10 w-10 rounded-full bg-blue-500 flex items-center justify-center">
                          <span className="text-white font-medium">
                            {n?.asset_no?.charAt(0)?.toUpperCase()}
                          </span>
                        </div>
                                </div> */}
                                <div className="">
                                  <div className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                    {data?.asset_no || "-"}
                                  </div>
                                  {/* <div className="text-sm text-gray-900 dark:text-gray-100">{user.email}</div> */}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                {data?.model_name || "-"}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900 dark:text-gray-100">
                                {data?.section?.floor?.block?.name || "-"} &gt; {data?.section?.floor?.name || "-"} &gt;
                                {data?.section?.name || "-"}
                              </div>
                            </td>
                             <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900 dark:text-gray-100">
                                {data?.ip_address || "-"} 
                              </div>
                            </td>
                             <td className="px-6 py-4 whitespace-nowrap">
                         <div className="text-sm text-gray-900 dark:text-gray-100">
  {data.last_working_on
    ? new Date(data.last_working_on)
        .toLocaleString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        })
        .replace(/ /g, "-")
        .replace(",-", " ")
    : "-"
  }
</div>
                            </td>

                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm">
                                {data?.is_working == 0 ? (
                                  <span className="px-3 py-1 rounded-full bg-red-200 text-red-800 font-medium">
                                    Not Working
                                  </span>
                                ) : (
                                  <span className="px-3 py-1 rounded-full bg-green-200 text-green-800 font-medium">
                                    Working
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm">
                                {data?.status == 0 ? (
                                  <span className="px-3 py-1 rounded-full bg-red-200 text-red-800 font-medium">
                                    Inactive
                                  </span>
                                ) : (
                                  <span className="px-3 py-1 rounded-full bg-green-200 text-green-800 font-medium">
                                    Active
                                  </span>
                                )}
                              </div>
                            </td>
                            {/* <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm text-gray-900 dark:text-gray-100">
                                  {data.status}
                                </div>
                              </td> */}

                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </Tab.Panel>
            <Tab.Panel>
              <div className="active pt-5">
                <div className="flex justify-between mb-4">
  <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
    Camera List
  </h2>

  <input
    type="text"
    placeholder="Search..."
    className="px-3 py-2 border rounded-lg focus:ring focus:ring-purple-300 
                         bg-white text-black dark:bg-gray-800 dark:text-white 
                         dark:border-gray-600"
    value={cameraSearchText}
    onChange={(e) => setCameraSearchText(e.target.value)}
  />
</div>
                 <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border 
                          border-gray-200 dark:border-gray-700 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                            Name
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                            Modal Name
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                            Location
                          </th>
                             <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                            IP Address
                          </th>
                             <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                            Last Working on
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                            Is Working
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                            Status
                          </th>
                        </tr>
                      </thead>

                <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                        {filteredCameras.map((data: any) => (
                          <tr key={data.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                {/* <div className="flex-shrink-0 h-10 w-10">
                                  <div className="h-10 w-10 rounded-full bg-blue-500 flex items-center justify-center">
                          <span className="text-white font-medium">
                            {n?.asset_no?.charAt(0)?.toUpperCase()}
                          </span>
                        </div>
                                </div> */}
                                <div className="">
                                  <div className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                    {data?.asset_no || "-"}
                                  </div>
                                  {/* <div className="text-sm text-gray-900 dark:text-gray-100">{user.email}</div> */}
                                </div>
                              </div>
                            </td>
                            <td className="px-6  py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                {data?.model_name || "-"}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900 dark:text-gray-100">
                                {data?.section?.floor?.block?.name || "-"} &gt; {data?.section?.floor?.name || "-"} &gt;
                                {data?.section?.name || "-"}
                              </div>
                            </td>
                             <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900 dark:text-gray-100">
                                {data?.ip_address || "-"} 
                              </div>
                            </td>
                             <td className="px-6 py-4 whitespace-nowrap">
                         <div className="text-sm text-gray-900 dark:text-gray-100">
  {data?.last_working_on
    ? new Date(data?.last_working_on)
        .toLocaleString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        })
        .replace(/ /g, "-")
        .replace(",-", " ")
    : "-"
  }
</div>




                            </td>

                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm">
                                {data?.is_working == 0 ? (
                                  <span className="px-3 py-1 rounded-full bg-red-200 text-red-800 font-medium">
                                    Not Working
                                  </span>
                                ) : (
                                  <span className="px-3 py-1 rounded-full bg-green-200 text-green-800 font-medium">
                                    Working
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm">
                                {data?.status == 0 ? (
                                  <span className="px-3 py-1 rounded-full bg-red-200 text-red-800 font-medium">
                                    Inactive
                                  </span>
                                ) : (
                                  <span className="px-3 py-1 rounded-full bg-green-200 text-green-800 font-medium">
                                    Active
                                  </span>
                                )}
                              </div>
                            </td>
                            {/* <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm text-gray-900 dark:text-gray-100">
                                  {data.status}
                                </div>
                              </td> */}

                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </Tab.Panel>
          </Tab.Panels>
        </Tab.Group>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full">
            {/* Header */}
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900">
                Inactive List
              </h3>
              <button
                className="text-gray-600 hover:text-black"
                onClick={() => setShowModal(false)}
              >
                ✕
              </button>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                        Name
                      </th>
                    </tr>
                  </thead>

                  <tbody className="bg-white divide-y divide-gray-200">
                    {inactivelist.map((data: any) => (
                      <tr key={data.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            {/* Text */}
                            <div className="ml-4">
                              <div className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                {data.name}
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-gray-200 bg-black hover:bg-black rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default healthCheck;