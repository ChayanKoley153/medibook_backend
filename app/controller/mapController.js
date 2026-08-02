const mapSchema = require("../model/mapModel");

class MapController {
  // Nearby Centers
  async areaMap(req, res) {
    try {
      const { lat, lng, distance } = req.query;

      const maxDistance = distance ? Number(distance) : 5000;

      const centers = await mapSchema.aggregate([
        {
          $geoNear: {
            near: {
              type: "Point",
              coordinates: [Number(lng), Number(lat)],
            },
            distanceField: "distance",
            maxDistance,
            spherical: true,
          },
        },
      ]);

      res.status(200).json({
        status: true,
        total: centers.length,
        data: centers,
      });
    } catch (err) {
      res.status(500).json({
        status: false,
        message: err.message,
      });
    }
  }

  // Create
  async createCenter(req, res) {
    try {
      const { name, address, phone, lat, lng } = req.body;

      const center = await mapSchema.create({
        name,
        address,
        phone,
        location: {
          type: "Point",
          coordinates: [Number(lng), Number(lat)],
        },
      });

      res.status(201).json({
        status: true,
        message: "Diagnostic center created successfully",
        data: center,
      });
    } catch (error) {
      res.status(500).json({
        status: false,
        message: error.message,
      });
    }
  }

  // List
  async centerList(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;

      const skip = (page - 1) * limit;

      const total = await mapSchema.countDocuments();

      const centers = await mapSchema
        .find()
        .sort({ _id: -1 })
        .skip(skip)
        .limit(limit);

      res.status(200).json({
        status: true,
        message: "Diagnostic center list fetched successfully",
        data: centers,
        pagination: {
          totalRecords: total,
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          limit,
          hasNextPage: page < Math.ceil(total / limit),
          hasPrevPage: page > 1,
        },
      });
    } catch (error) {
      res.status(500).json({
        status: false,
        message: error.message,
      });
    }
  }

  // Update
  async updateCenter(req, res) {
    try {
      const { id, name, address, phone, lat, lng } = req.body;

      const updated = await mapSchema.findByIdAndUpdate(
        id,
        {
          name,
          address,
          phone,
          location: {
            type: "Point",
            coordinates: [Number(lng), Number(lat)],
          },
        },
        { new: true },
      );

      if (!updated) {
        return res.status(404).json({
          status: false,
          message: "Diagnostic center not found",
        });
      }

      res.status(200).json({
        status: true,
        message: "Diagnostic center updated successfully",
        data: updated,
      });
    } catch (error) {
      res.status(500).json({
        status: false,
        message: error.message,
      });
    }
  }

  // Delete
  async deleteCenter(req, res) {
    try {
      const { id } = req.body;

      const deleted = await mapSchema.findByIdAndDelete(id);

      if (!deleted) {
        return res.status(404).json({
          status: false,
          message: "Diagnostic center not found",
        });
      }

      res.status(200).json({
        status: true,
        message: "Diagnostic center deleted successfully",
      });
    } catch (error) {
      res.status(500).json({
        status: false,
        message: error.message,
      });
    }
  }
}

module.exports = new MapController();
